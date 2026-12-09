import type {
  AssistantId,
  LanguagePreference,
  PendingToolAction,
  VoiceState,
} from '../types';

export interface LiveVoiceCallbacks {
  onStateChange: (state: VoiceState) => void;
  onInputTranscript: (text: string) => void;
  onOutputTranscript: (text: string) => void;
  onTurnComplete: () => void;
  onAudioLevel: (level: number) => void;
  onToolAction: (action: PendingToolAction) => void;
  onError: (message: string) => void;
}

function float32ToBase64Pcm16(float32: Float32Array): string {
  const pcm16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const pcm16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    float32[i] = pcm16[i] / 32768;
  }
  return float32;
}

function downsampleTo16k(
  samples: Float32Array,
  inputRate: number,
): Float32Array {
  if (inputRate === 16000 || inputRate <= 0) return samples;
  const ratio = inputRate / 16000;
  const outLength = Math.max(1, Math.floor(samples.length / ratio));
  const result = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(samples.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += samples[j];
      count++;
    }
    result[i] = count > 0 ? sum / count : samples[start] || 0;
  }
  return result;
}

export class LiveVoiceService {
  private ws: WebSocket | null = null;
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private outputAnalyser: AnalyserNode | null = null;
  private inputAnalyser: AnalyserNode | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private meterTimer: number | null = null;
  private state: VoiceState = 'idle';
  private playbackRate = 1.0;
  private callbacks: LiveVoiceCallbacks;

  constructor(callbacks: LiveVoiceCallbacks) {
    this.callbacks = callbacks;
  }

  getState(): VoiceState {
    return this.state;
  }

  setPlaybackRate(rate: number): void {
    this.playbackRate = Math.min(1.6, Math.max(0.7, rate));
  }

  private setState(next: VoiceState): void {
    if (this.state === next) return;
    this.state = next;
    this.callbacks.onStateChange(next);
  }

  async start(
    assistantId: AssistantId,
    language: LanguagePreference,
    playbackRate = 1.0,
  ): Promise<void> {
    if (this.state !== 'idle') {
      await this.stop();
    }
    this.playbackRate = Math.min(1.6, Math.max(0.7, playbackRate));
    this.setState('connecting');

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 16000,
        },
      });
    } catch (err) {
      this.setState('idle');
      const msg =
        err instanceof Error
          ? err.message
          : 'Microphone permission denied or unavailable.';
      this.callbacks.onError(msg);
      throw err;
    }

    this.inputCtx = new AudioContext({ sampleRate: 16000 });
    this.outputCtx = new AudioContext({ sampleRate: 24000 });
    this.nextStartTime = this.outputCtx.currentTime;

    this.inputAnalyser = this.inputCtx.createAnalyser();
    this.inputAnalyser.fftSize = 256;

    this.outputAnalyser = this.outputCtx.createAnalyser();
    this.outputAnalyser.fftSize = 256;
    this.outputAnalyser.connect(this.outputCtx.destination);

    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${location.host}/api/live?assistant=${encodeURIComponent(
      assistantId,
    )}&lang=${encodeURIComponent(language)}`;

    try {
      await new Promise<void>((resolve, reject) => {
        const ws = new WebSocket(wsUrl);
        this.ws = ws;
        let settled = false;

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type: string;
              text?: string;
              data?: string;
              name?: PendingToolAction['name'];
              args?: Record<string, string>;
              message?: string;
            };

            if (msg.type === 'ready') {
              settled = true;
              this.setState('listening');
              this.startMicStreaming();
              this.startLevelMeter();
              resolve();
            } else if (msg.type === 'inputTranscript' && msg.text) {
              this.setState('thinking');
              this.callbacks.onInputTranscript(msg.text);
            } else if (msg.type === 'outputTranscript' && msg.text) {
              this.setState('speaking');
              this.callbacks.onOutputTranscript(msg.text);
            } else if (msg.type === 'audio' && msg.data) {
              this.setState('speaking');
              this.enqueueAudioChunk(msg.data);
            } else if (msg.type === 'interrupted') {
              this.interruptPlayback();
              this.setState('listening');
            } else if (msg.type === 'turnComplete') {
              this.callbacks.onTurnComplete();
              if (this.activeSources.size === 0) {
                this.setState('listening');
              }
            } else if (msg.type === 'toolAction' && msg.name) {
              this.callbacks.onToolAction({
                id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                name: msg.name,
                args: msg.args ?? {},
              });
            } else if (msg.type === 'error') {
              const errMsg = msg.message || 'Live voice session error.';
              this.callbacks.onError(errMsg);
              if (!settled) {
                settled = true;
                reject(new Error(errMsg));
              }
            } else if (msg.type === 'closed') {
              void this.stop();
            }
          } catch (err) {
            console.error('LiveVoice message parse error:', err);
          }
        };

        ws.onerror = () => {
          const errMsg = 'WebSocket connection to Gemini Live failed.';
          this.callbacks.onError(errMsg);
          if (!settled) {
            settled = true;
            reject(new Error(errMsg));
          }
        };

        ws.onclose = () => {
          if (!settled) {
            settled = true;
            reject(new Error('Gemini Live connection closed before ready.'));
          }
          if (this.state !== 'idle') {
            void this.stop();
          }
        };
      });
    } catch (err) {
      await this.stop();
      throw err;
    }
  }

  private startMicStreaming(): void {
    if (!this.inputCtx || !this.mediaStream || !this.inputAnalyser) return;
    const source = this.inputCtx.createMediaStreamSource(this.mediaStream);
    const processor = this.inputCtx.createScriptProcessor(4096, 1, 1);
    this.processor = processor;
    const sampleRate = this.inputCtx.sampleRate;

    source.connect(this.inputAnalyser);
    this.inputAnalyser.connect(processor);
    processor.connect(this.inputCtx.destination);

    processor.onaudioprocess = (e) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const rawSamples = e.inputBuffer.getChannelData(0);
      const resampled = downsampleTo16k(rawSamples, sampleRate);
      const base64 = float32ToBase64Pcm16(resampled);
      this.ws.send(JSON.stringify({ audio: base64 }));
    };
  }

  private enqueueAudioChunk(base64Pcm: string): void {
    if (!this.outputCtx || !this.outputAnalyser) return;
    const float32 = base64Pcm16ToFloat32(base64Pcm);
    const buffer = this.outputCtx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(new Float32Array(float32), 0);

    const src = this.outputCtx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = this.playbackRate;
    src.connect(this.outputAnalyser);

    const now = this.outputCtx.currentTime;
    const startAt = Math.max(now + 0.01, this.nextStartTime);
    src.start(startAt);
    this.nextStartTime = startAt + buffer.duration / this.playbackRate;

    this.activeSources.add(src);
    src.onended = () => {
      this.activeSources.delete(src);
      if (this.activeSources.size === 0 && this.state === 'speaking') {
        this.setState('listening');
      }
    };
  }

  interruptPlayback(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    this.activeSources.clear();
    if (this.outputCtx) {
      this.nextStartTime = this.outputCtx.currentTime;
    }
  }

  sendTextHint(text: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && text.trim()) {
      this.ws.send(JSON.stringify({ text: text.trim() }));
    }
  }

  private startLevelMeter(): void {
    if (this.meterTimer !== null) {
      window.clearInterval(this.meterTimer);
    }
    const bins = new Uint8Array(64);
    this.meterTimer = window.setInterval(() => {
      const analyser =
        this.state === 'speaking' ? this.outputAnalyser : this.inputAnalyser;
      if (!analyser) return;
      analyser.getByteFrequencyData(bins);
      let sum = 0;
      for (let i = 0; i < bins.length; i++) sum += bins[i];
      const level = Math.min(1, sum / (bins.length * 140));
      this.callbacks.onAudioLevel(level);
    }, 60);
  }

  async stop(): Promise<void> {
    if (this.meterTimer !== null) {
      window.clearInterval(this.meterTimer);
      this.meterTimer = null;
    }
    this.interruptPlayback();

    try {
      this.processor?.disconnect();
    } catch {
      // ignore
    }
    this.processor = null;

    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) {
        track.stop();
      }
      this.mediaStream = null;
    }

    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }

    if (this.inputCtx) {
      try {
        await this.inputCtx.close();
      } catch {
        // ignore
      }
      this.inputCtx = null;
    }

    if (this.outputCtx) {
      try {
        await this.outputCtx.close();
      } catch {
        // ignore
      }
      this.outputCtx = null;
    }

    this.callbacks.onAudioLevel(0);
    this.setState('idle');
  }
}
