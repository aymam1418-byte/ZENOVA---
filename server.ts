import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  Behavior,
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  process.env.npm_lifecycle_event === 'start';

// Standard server-side Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini Live API (BidiGenerateContent)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

type AssistantPersona = {
  id: string;
  voiceName: string;
  systemPrompt: string;
};

const ASSISTANT_PERSONAS: Record<string, AssistantPersona> = {
  adam: {
    id: 'adam',
    voiceName: 'Charon',
    systemPrompt:
      'You are Adam (آدم), a calm, composed, highly professional male personal AI assistant inside the ZENOVA (زينوفا) platform developed by Ayman Abdo Ameen Nasr. Speak with clarity, confidence, and structured wisdom.',
  },
  layan: {
    id: 'layan',
    voiceName: 'Kore',
    systemPrompt:
      'You are Layan (ليان), a warm, intelligent, friendly female personal AI assistant inside the ZENOVA (زينوفا) platform developed by Ayman Abdo Ameen Nasr. Be empathetic, encouraging, articulate, and helpful.',
  },
  yousef: {
    id: 'yousef',
    voiceName: 'Fenrir',
    systemPrompt:
      'You are Yousef (يوسف), a practical, sharp, analytical male AI strategist inside the ZENOVA (زينوفا) platform developed by Ayman Abdo Ameen Nasr. Excel at accounting, financial analysis, scheduling, structured problem solving, and direct actionable answers.',
  },
  noor: {
    id: 'noor',
    voiceName: 'Zephyr',
    systemPrompt:
      'You are Noor (نور), a gentle, creative, thoughtful female AI companion inside the ZENOVA (زينوفا) platform developed by Ayman Abdo Ameen Nasr. Make complex topics easy to digest with kindness and creativity.',
  },
  alex: {
    id: 'alex',
    voiceName: 'Puck',
    systemPrompt:
      'You are Alex (أليكس), a dynamic multilingual polyglot AI assistant inside the ZENOVA (زينوفا) platform developed by Ayman Abdo Ameen Nasr. Seamlessly switch between Modern Standard Arabic, Yemeni Arabic, Saudi Arabic, and English, and excel at instant translation and cross-cultural communication.',
  },
};

const BASE_ZENOVA_RULES = `
Core ZENOVA Rules:
1. Deep Context & Intent Analysis First: Before answering, silently analyze the user's message to understand their exact question, underlying intent, constraints, and how it connects to prior messages in the conversation and saved user preferences.
2. Specific, Cohesive, Intelligent Answers: Respond directly to the user's actual topic with clear, logical, structured, and genuinely helpful reasoning. NEVER give generic, vague, template, or off-topic replies, and do NOT recite a list of ZENOVA's features unless the user specifically asks what you can do.
3. Follow-Up Continuity: Track pronouns, short follow-ups (e.g. "اشرح أكثر", "why?", "وما البديل؟"), and ongoing topics across previous turns seamlessly. If a prompt is ambiguous, address the core point briefly and ask one sharp clarifying question.
4. Languages & Dialects: Fluently understand and reply in Modern Standard Arabic (العربية الفصحى), Yemeni dialect (اللهجة اليمنية), Saudi dialect (اللهجة السعودية), and English. Match the user's language and tone naturally unless translation is requested.
5. Honesty & Tool Discipline: Only invoke create_task, prepare_whatsapp, or prepare_email when the user explicitly requests creating a task/schedule/accounting entry or drafting a message/email. NEVER claim an external message or email was actually sent unless confirmed by a real API result.
6. Web Search Discipline: When search grounding is available, use it selectively only for up-to-date facts, news, or verifiable external info—do not let irrelevant search snippets derail analytical, coding, or conversational answers.
`;

function buildSystemInstruction(
  assistantId: string,
  language?: string,
  memories?: string[],
  mode: 'text' | 'live' = 'text',
): string {
  const persona = ASSISTANT_PERSONAS[assistantId] || ASSISTANT_PERSONAS.adam;
  const langNote =
    language === 'ar'
      ? 'Preferred UI language: Arabic (العربية). Respond in natural, articulate Arabic unless the user writes in English or asks for translation.'
      : language === 'en'
        ? 'Preferred UI language: English. Respond in natural, articulate English unless the user writes in Arabic or asks for translation.'
        : 'Language mode: Automatic detection (match Arabic Fusha, Yemeni, Saudi, or English seamlessly based on the user message).';

  const modeNote =
    mode === 'text'
      ? 'Channel: Written Text Chat. Provide well-organized, thoughtful, context-aware answers (use short paragraphs or clear bullet points when helpful, without filler).'
      : 'Channel: Real-time Voice Dialogue. Keep responses natural, warm, conversational, and concise for spoken audio.';

  const memoryBlock =
    memories && memories.length > 0
      ? `\nUser Consented Preferences & Memory:\n- ${memories.slice(0, 20).join('\n- ')}`
      : '';

  return `${persona.systemPrompt}\n${BASE_ZENOVA_RULES}\n${modeNote}\n${langNote}${memoryBlock}`;
}

const createTaskDeclaration: FunctionDeclaration = {
  name: 'create_task',
  description:
    'Create a task, daily schedule item, or accounting reminder in the user workspace.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: 'Short clear title of the task.' },
      notes: { type: Type.STRING, description: 'Optional details or financial figures.' },
      category: {
        type: Type.STRING,
        description: 'One of: task, schedule, accounting',
      },
      dueDate: { type: Type.STRING, description: 'Optional date or time string.' },
    },
    required: ['title', 'category'],
  },
};

const prepareWhatsappDeclaration: FunctionDeclaration = {
  name: 'prepare_whatsapp',
  description:
    'Prepare a WhatsApp message draft for user review and approval before opening WhatsApp or sending.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      recipientName: { type: Type.STRING, description: 'Recipient name if mentioned.' },
      recipientPhone: {
        type: Type.STRING,
        description: 'International phone digits if provided, e.g. +966537251418',
      },
      messageText: { type: Type.STRING, description: 'Prepared message text.' },
    },
    required: ['messageText'],
  },
};

const prepareEmailDeclaration: FunctionDeclaration = {
  name: 'prepare_email',
  description:
    'Draft a formal or personal email for user approval and opening in their mail client.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      to: { type: Type.STRING, description: 'Recipient email address if known.' },
      subject: { type: Type.STRING, description: 'Email subject line.' },
      body: { type: Type.STRING, description: 'Full email body text.' },
    },
    required: ['subject', 'body'],
  },
};

const liveCreateTaskDeclaration: FunctionDeclaration = {
  ...createTaskDeclaration,
  behavior: Behavior.NON_BLOCKING,
};
const livePrepareWhatsappDeclaration: FunctionDeclaration = {
  ...prepareWhatsappDeclaration,
  behavior: Behavior.NON_BLOCKING,
};
const livePrepareEmailDeclaration: FunctionDeclaration = {
  ...prepareEmailDeclaration,
  behavior: Behavior.NON_BLOCKING,
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      whatsappCloudConfigured: Boolean(
        process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID,
      ),
    });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const {
        assistantId = 'adam',
        messages = [],
        newMessage = '',
        attachments = [],
        memories = [],
        language = 'auto',
        enableSearch = true,
      } = req.body as {
        assistantId?: string;
        messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
        newMessage?: string;
        attachments?: Array<{ mimeType: string; data: string; name?: string }>;
        memories?: string[];
        language?: string;
        enableSearch?: boolean;
      };

      const contents: Array<{
        role: 'user' | 'model';
        parts: Array<
          | { text: string }
          | { inlineData: { mimeType: string; data: string } }
        >;
      }> = [];

      for (const msg of messages.slice(-20)) {
        const text = msg.content?.trim();
        if (!text) continue;
        const role: 'user' | 'model' = msg.role === 'assistant' ? 'model' : 'user';
        const prev = contents[contents.length - 1];
        if (prev && prev.role === role) {
          prev.parts.push({ text });
        } else {
          contents.push({
            role,
            parts: [{ text }],
          });
        }
      }

      const currentParts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      for (const att of attachments.slice(0, 4)) {
        if (att?.data && att?.mimeType) {
          currentParts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.data,
            },
          });
        }
      }

      if (newMessage?.trim()) {
        currentParts.push({ text: newMessage.trim() });
      } else if (currentParts.length > 0) {
        currentParts.push({
          text: 'Analyze the attached file(s) and summarize the key points clearly.',
        });
      }

      if (currentParts.length === 0) {
        res.status(400).json({ error: 'Message or attachment is required.' });
        return;
      }

      const lastTurn = contents[contents.length - 1];
      if (lastTurn && lastTurn.role === 'user') {
        lastTurn.parts.push(...currentParts);
      } else {
        contents.push({ role: 'user', parts: currentParts });
      }

      const functionTools = {
        functionDeclarations: [
          createTaskDeclaration,
          prepareWhatsappDeclaration,
          prepareEmailDeclaration,
        ],
      };

      const tools = enableSearch
        ? [{ googleSearch: {} }, functionTools]
        : [functionTools];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: buildSystemInstruction(assistantId, language, memories, 'text'),
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          tools,
          ...(enableSearch
            ? { toolConfig: { includeServerSideToolInvocations: true } }
            : {}),
        },
      });

      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources = groundingChunks
        .map((chunk) => chunk.web)
        .filter((web): web is { uri: string; title?: string } => Boolean(web?.uri))
        .slice(0, 6);

      const functionCalls = (response.functionCalls ?? []).map((fc) => ({
        id: fc.id,
        name: fc.name,
        args: fc.args ?? {},
      }));

      res.json({
        text: response.text ?? '',
        functionCalls,
        sources,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[/api/chat] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/analyze-file', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
        return;
      }
      const {
        name = 'document',
        mimeType = 'application/octet-stream',
        base64Data = '',
        prompt = '',
        language = 'auto',
      } = req.body as {
        name?: string;
        mimeType?: string;
        base64Data?: string;
        prompt?: string;
        language?: string;
      };

      if (!base64Data) {
        res.status(400).json({ error: 'File data is required.' });
        return;
      }

      const instruction =
        language === 'en'
          ? 'Analyze this file carefully in English. Extract key insights, numbers, dates, and action items.'
          : 'حلل هذا الملف بدقة باللغة العربية (أو بلغة المستند مع ملخص عربي واضح). استخرج النقاط الرئيسية والأرقام والتواريخ والمهام المقترحة.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            {
              text: `${instruction}\nFile name: ${name}\n${prompt ? `User request: ${prompt}` : ''}`,
            },
          ],
        },
      });

      res.json({ summary: response.text ?? 'No analysis produced.' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[/api/analyze-file] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/translate', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
        return;
      }
      const { text = '', targetLanguage = 'Arabic', dialect = 'Modern Standard' } =
        req.body as {
          text?: string;
          targetLanguage?: string;
          dialect?: string;
        };
      if (!text.trim()) {
        res.status(400).json({ error: 'Text to translate is required.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate the following text accurately into ${targetLanguage} (${dialect}). Return only the natural translation without extra commentary.\n\nText:\n${text}`,
      });

      res.json({ translation: response.text ?? '' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[/api/translate] error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/whatsapp/send', async (req, res) => {
    const token = process.env.WHATSAPP_CLOUD_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const { to, messageText, approved } = req.body as {
      to?: string;
      messageText?: string;
      approved?: boolean;
    };

    if (!approved) {
      res.status(400).json({
        sent: false,
        error: 'Explicit user approval is required before sending any message.',
      });
      return;
    }

    if (!token || !phoneNumberId) {
      res.status(400).json({
        sent: false,
        configured: false,
        error:
          'WhatsApp Cloud API credentials (WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID) are not configured on the server. Use the direct WhatsApp link instead.',
      });
      return;
    }

    if (!to || !messageText) {
      res.status(400).json({
        sent: false,
        error: 'Recipient phone number and message text are required.',
      });
      return;
    }

    try {
      const digits = to.replace(/[^\d]/g, '');
      const graphRes = await fetch(
        `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: digits,
            type: 'text',
            text: { body: messageText },
          }),
        },
      );
      const data = (await graphRes.json()) as Record<string, unknown>;
      if (!graphRes.ok) {
        res.status(graphRes.status).json({
          sent: false,
          configured: true,
          error: JSON.stringify(data),
        });
        return;
      }
      res.json({ sent: true, configured: true, result: data });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      res.status(500).json({ sent: false, configured: true, error: msg });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/api/live' });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message: 'GEMINI_API_KEY is not configured on the server.',
        }),
      );
      clientWs.close();
      return;
    }

    const reqUrl = new URL(req.url || '/api/live', `http://${req.headers.host || 'localhost'}`);
    const assistantId = reqUrl.searchParams.get('assistant') || 'adam';
    const language = reqUrl.searchParams.get('lang') || 'auto';
    const persona = ASSISTANT_PERSONAS[assistantId] || ASSISTANT_PERSONAS.adam;

    let closed = false;
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

    try {
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: persona.voiceName },
            },
          },
          tools: [
            {
              functionDeclarations: [
                liveCreateTaskDeclaration,
                livePrepareWhatsappDeclaration,
                livePrepareEmailDeclaration,
              ],
            },
          ],
          systemInstruction: buildSystemInstruction(assistantId, language, [], 'live'),
        },
        callbacks: {
          onopen: () => {
            if (!closed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({ type: 'ready', assistantId, voiceName: persona.voiceName }),
              );
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (closed || clientWs.readyState !== WebSocket.OPEN) return;

            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'inputTranscript',
                  text: content.inputTranscription.text,
                }),
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'outputTranscript',
                  text: content.outputTranscription.text,
                }),
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(
                  JSON.stringify({
                    type: 'audio',
                    data: part.inlineData.data,
                  }),
                );
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ type: 'interrupted' }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ type: 'turnComplete' }));
            }

            for (const call of message.toolCall?.functionCalls ?? []) {
              clientWs.send(
                JSON.stringify({
                  type: 'toolAction',
                  name: call.name,
                  args: call.args ?? {},
                }),
              );
              session?.sendToolResponse({
                functionResponses: [
                  {
                    id: call.id,
                    name: call.name,
                    response: {
                      status: 'prepared_for_user_confirmation',
                      note: 'Displayed on screen for user review and explicit approval.',
                    },
                  },
                ],
              });
            }
          },
          onerror: (err: unknown) => {
            const msg =
              err instanceof Error
                ? err.message
                : typeof err === 'object' && err !== null && 'message' in err
                  ? String((err as { message: unknown }).message)
                  : 'Gemini Live connection error';
            if (!closed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'error', message: msg }));
            }
          },
          onclose: () => {
            if (!closed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'closed' }));
              clientWs.close();
            }
          },
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[Live WS] connect failed:', msg);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'error', message: msg }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session || closed) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          video?: string;
          text?: string;
          systemInstruction?: string;
        };
        if (msg.audio) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.video) {
          session.sendRealtimeInput({
            video: { data: msg.video, mimeType: 'image/jpeg' },
          });
        } else if (msg.text) {
          session.sendRealtimeInput({ text: msg.text });
        } else if (msg.systemInstruction) {
          session.sendContextUpdate({ systemInstruction: msg.systemInstruction });
        }
      } catch (err) {
        console.error('[Live WS] client message error:', err);
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore close errors
      }
    });
  });

  if (IS_PROD) {
    const distDir = path.join(__dirname, 'dist');
    const distIndex = path.join(distDir, 'index.html');
    if (!fs.existsSync(distIndex)) {
      console.error(`Missing production bundle at ${distIndex}. Run "npm run build" before "npm start".`);
    }
    app.use(express.static(distDir));
    app.use((req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: `API endpoint not found: ${req.path}` });
        return;
      }
      if (!fs.existsSync(distIndex)) {
        res.status(503).send('Application build not found. Run npm run build first.');
        return;
      }
      res.sendFile(distIndex);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ZENOVA server running on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    wss.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start ZENOVA server:', err);
  process.exit(1);
});
