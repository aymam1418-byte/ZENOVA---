import * as THREE from 'three';
import * as xb from 'xrblocks';
import { ASSISTANTS, getAssistantById } from '../constants';
import type { AssistantId, VoiceState } from '../types';

export interface ZenovaXRCallbacks {
  onToggleVoice: () => void;
  onSelectAssistant: (id: AssistantId) => void;
}

export class ZenovaXRScene extends xb.Script {
  private callbacks: ZenovaXRCallbacks;
  private coreGroup = new THREE.Group();
  private coreMesh?: THREE.Mesh<THREE.IcosahedronGeometry, THREE.MeshStandardMaterial>;
  private wireMesh?: THREE.Mesh<THREE.IcosahedronGeometry, THREE.MeshBasicMaterial>;
  private ring1?: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  private ring2?: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  private particles?: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private assistantNodes: Array<{
    id: AssistantId;
    mesh: THREE.Mesh<THREE.OctahedronGeometry, THREE.MeshStandardMaterial>;
    angle: number;
  }> = [];

  private spatialCard?: xb.UICard;
  private statusText?: xb.UIText;
  private assistantText?: xb.UIText;
  private transcriptText?: xb.UIText;
  private voiceBtn?: xb.UIButton;

  private voiceState: VoiceState = 'idle';
  private audioLevel = 0;
  private currentAssistantId: AssistantId = 'adam';
  private targetColor = new THREE.Color(0x3b82f6);
  private currentColor = new THREE.Color(0x3b82f6);
  private elapsed = 0;

  constructor(callbacks: ZenovaXRCallbacks) {
    super();
    this.callbacks = callbacks;
  }

  init(): void {
    this.add(new THREE.HemisphereLight(0xdbeafe, 0x1e1b4b, 2.4));
    const keyLight = new THREE.DirectionalLight(0x818cf8, 2.5);
    keyLight.position.set(1.5, 3, 2);
    this.add(keyLight);

    const rimLight = new THREE.PointLight(0xa855f7, 3.0, 8);
    rimLight.position.set(-1.5, 1.8, -1.2);
    this.add(rimLight);

    this.buildCore();
    this.buildSpatialCard();
  }

  private buildCore(): void {
    this.coreGroup.position.set(0, 1.45, -1.9);
    this.add(this.coreGroup);

    const coreGeo = new THREE.IcosahedronGeometry(0.24, 3);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      metalness: 0.72,
    });
    this.coreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.coreMesh.name = 'ZENOVA Core';
    this.coreGroup.add(this.coreMesh);

    const wireGeo = new THREE.IcosahedronGeometry(0.32, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      wireframe: true,
      transparent: true,
      opacity: 0.38,
    });
    this.wireMesh = new THREE.Mesh(wireGeo, wireMat);
    this.wireMesh.xb = { pointerEvents: 'none' };
    this.coreGroup.add(this.wireMesh);

    const ring1Geo = new THREE.TorusGeometry(0.46, 0.008, 16, 96);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
    });
    this.ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    this.ring1.rotation.x = Math.PI * 0.38;
    this.ring1.xb = { pointerEvents: 'none' };
    this.coreGroup.add(this.ring1);

    const ring2Geo = new THREE.TorusGeometry(0.56, 0.006, 16, 96);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.45,
    });
    this.ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    this.ring2.rotation.y = Math.PI * 0.35;
    this.ring2.xb = { pointerEvents: 'none' };
    this.coreGroup.add(this.ring2);

    // Orbital particle cloud
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 0.65 + Math.random() * 1.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.7;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.014,
      transparent: true,
      opacity: 0.75,
    });
    this.particles = new THREE.Points(pGeo, pMat);
    this.particles.xb = { pointerEvents: 'none' };
    this.coreGroup.add(this.particles);

    // 5 Orbiting Assistant Totem Nodes
    const nodeGeo = new THREE.OctahedronGeometry(0.055, 0);
    ASSISTANTS.forEach((assistant, idx) => {
      const angle = (idx / ASSISTANTS.length) * Math.PI * 2;
      const mat = new THREE.MeshStandardMaterial({
        color: assistant.accentNumber,
        emissive: assistant.accentNumber,
        emissiveIntensity: assistant.id === this.currentAssistantId ? 0.9 : 0.25,
        roughness: 0.25,
        metalness: 0.6,
      });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.name = `Assistant ${assistant.nameEn}`;
      mesh.userData.assistantId = assistant.id;
      mesh.position.set(Math.cos(angle) * 0.72, 0, Math.sin(angle) * 0.72);
      this.coreGroup.add(mesh);
      this.assistantNodes.push({ id: assistant.id, mesh, angle });
    });
  }

  private buildSpatialCard(): void {
    this.assistantText = new xb.UIText({
      text: 'Assistant: Adam (آدم)',
      style: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', color: '#93c5fd' },
    });

    this.statusText = new xb.UIText({
      text: 'Voice Ready • Click or Pinch Start',
      style: { fontSize: 17, textAlign: 'center', color: '#e2e8f0', opacity: 0.85 },
    });

    this.transcriptText = new xb.UIText({
      text: 'ZENOVA Spatial Voice Hub — Speak Arabic or English naturally.',
      style: {
        width: '100%',
        height: 110,
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#090d1f',
        fontSize: 16,
        lineHeight: 1.35,
        whiteSpace: 'pre-line',
        overflow: 'hidden',
      },
    });

    this.voiceBtn = new xb.UIButton({
      label: 'Start Live Voice',
      icon: 'mic',
      style: { flexGrow: 1 },
      onClick: () => this.callbacks.onToggleVoice(),
    });

    const assistantButtons = ASSISTANTS.map(
      (a) =>
        new xb.UIButton({
          label: a.nameEn,
          style: { flexGrow: 1, fontSize: 14 },
          onClick: () => this.callbacks.onSelectAssistant(a.id),
        }),
    );

    this.spatialCard = new xb.UICard({
      size: { width: 0.68, height: 'auto' },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 12,
        padding: 18,
      },
      children: [
        new xb.UIText({
          text: 'ZENOVA | زينوفا',
          style: { fontSize: 28, fontWeight: 'bold', textAlign: 'center' },
        }),
        this.assistantText,
        this.statusText,
        this.transcriptText,
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 6 },
          children: assistantButtons,
        }),
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 10 },
          children: [this.voiceBtn, new xb.UIExitButton()],
        }),
      ],
    });
    this.spatialCard.position.set(0, 1.05, -1.25);
    this.spatialCard.name = 'ZENOVA Spatial Console';
    this.add(this.spatialCard);
  }

  onSelectStart(event: xb.SelectEvent): void {
    const target = event.target as THREE.Object3D | undefined;
    if (target?.userData?.assistantId) {
      this.callbacks.onSelectAssistant(target.userData.assistantId as AssistantId);
      event.stopPropagation();
    } else if (target === this.coreMesh) {
      this.callbacks.onToggleVoice();
      event.stopPropagation();
    }
  }

  setAssistant(id: AssistantId): void {
    this.currentAssistantId = id;
    const cfg = getAssistantById(id);
    this.targetColor.set(cfg.accentHex);
    if (this.assistantText) {
      this.assistantText.text = `Assistant: ${cfg.nameEn} (${cfg.nameAr})`;
    }
    this.assistantNodes.forEach((node) => {
      node.mesh.material.emissiveIntensity = node.id === id ? 1.2 : 0.25;
      node.mesh.scale.setScalar(node.id === id ? 1.35 : 0.9);
    });
  }

  setVoiceState(state: VoiceState, level = 0): void {
    this.voiceState = state;
    this.audioLevel = level;
    if (this.statusText) {
      const labels: Record<VoiceState, string> = {
        idle: 'Voice Ready • Click or Pinch Start',
        connecting: 'Connecting to Gemini Live...',
        listening: 'Listening • Speak naturally...',
        thinking: 'Thinking...',
        speaking: 'Speaking • Interrupt anytime',
      };
      this.statusText.text = labels[state];
    }
    if (this.voiceBtn) {
      this.voiceBtn.label = state === 'idle' ? 'Start Live Voice' : 'Stop Voice';
      this.voiceBtn.icon = state === 'idle' ? 'mic' : 'stop';
    }
  }

  setAudioLevel(level: number): void {
    this.audioLevel = level;
  }

  setTranscript(text: string): void {
    if (this.transcriptText && text.trim()) {
      this.transcriptText.text = text.slice(-420);
    }
  }

  setSpatialCardVisible(visible: boolean): void {
    if (this.spatialCard) {
      this.spatialCard.visible = visible;
    }
  }

  update(): void {
    const dt = Math.min(0.05, xb.getDeltaTime() || 0.016);
    this.elapsed += dt;

    this.currentColor.lerp(this.targetColor, 0.08);

    const speedMult =
      this.voiceState === 'speaking'
        ? 2.6
        : this.voiceState === 'thinking'
          ? 3.4
          : this.voiceState === 'listening'
            ? 1.5
            : 0.6;

    const pulse =
      this.voiceState === 'idle'
        ? 1 + Math.sin(this.elapsed * 2) * 0.03
        : 1 + this.audioLevel * 0.35 + Math.sin(this.elapsed * 6) * 0.04;

    if (this.coreMesh) {
      this.coreMesh.rotation.y += dt * 0.55 * speedMult;
      this.coreMesh.rotation.x += dt * 0.25 * speedMult;
      this.coreMesh.scale.setScalar(pulse);
      this.coreMesh.material.color.copy(this.currentColor);
      this.coreMesh.material.emissive.copy(this.currentColor);
      this.coreMesh.material.emissiveIntensity =
        this.voiceState === 'idle' ? 0.7 : 1.15 + this.audioLevel * 0.8;
    }

    if (this.wireMesh) {
      this.wireMesh.rotation.y -= dt * 0.4 * speedMult;
      this.wireMesh.rotation.z += dt * 0.2 * speedMult;
      this.wireMesh.scale.setScalar(1 + this.audioLevel * 0.22);
    }

    if (this.ring1) {
      this.ring1.rotation.z += dt * 0.7 * speedMult;
      this.ring1.material.color.copy(this.currentColor);
    }
    if (this.ring2) {
      this.ring2.rotation.x -= dt * 0.5 * speedMult;
    }
    if (this.particles) {
      this.particles.rotation.y += dt * 0.08 * speedMult;
    }

    this.assistantNodes.forEach((node) => {
      node.angle += dt * 0.28;
      node.mesh.position.x = Math.cos(node.angle) * 0.72;
      node.mesh.position.z = Math.sin(node.angle) * 0.72;
      node.mesh.position.y = Math.sin(this.elapsed * 2 + node.angle) * 0.08;
      node.mesh.rotation.y += dt * 1.2;
    });
  }

  dispose(): void {
    this.coreMesh?.geometry.dispose();
    this.coreMesh?.material.dispose();
    this.wireMesh?.geometry.dispose();
    this.wireMesh?.material.dispose();
    this.ring1?.geometry.dispose();
    this.ring1?.material.dispose();
    this.ring2?.geometry.dispose();
    this.ring2?.material.dispose();
    this.particles?.geometry.dispose();
    this.particles?.material.dispose();
    this.assistantNodes.forEach((n) => {
      n.mesh.geometry.dispose();
      n.mesh.material.dispose();
    });
  }
}
