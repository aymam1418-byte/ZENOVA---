import type {
  AssistantId,
  GroundingSource,
  LanguagePreference,
  PendingToolAction,
} from '../types';

export interface ServerHealth {
  ok: boolean;
  hasGeminiKey: boolean;
  whatsappCloudConfigured: boolean;
}

export async function fetchServerHealth(): Promise<ServerHealth> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error('Failed to reach ZENOVA backend server.');
  }
  return res.json();
}

export async function sendChatToGemini(params: {
  assistantId: AssistantId;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  newMessage: string;
  attachments?: Array<{ mimeType: string; data: string; name?: string }>;
  memories?: string[];
  language: LanguagePreference;
  enableSearch?: boolean;
}): Promise<{
  text: string;
  functionCalls: Array<{
    id?: string;
    name: PendingToolAction['name'];
    args: Record<string, string>;
  }>;
  sources: GroundingSource[];
}> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gemini chat request failed.');
  }
  return data;
}

export async function analyzeFileWithGemini(params: {
  name: string;
  mimeType: string;
  base64Data: string;
  prompt?: string;
  language: LanguagePreference;
}): Promise<{ summary: string }> {
  const res = await fetch('/api/analyze-file', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'File analysis failed.');
  }
  return data;
}

export async function translateWithGemini(params: {
  text: string;
  targetLanguage: string;
  dialect: string;
}): Promise<{ translation: string }> {
  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Translation failed.');
  }
  return data;
}

export async function sendWhatsAppCloudMessage(params: {
  to: string;
  messageText: string;
  approved: boolean;
}): Promise<{ sent: boolean; configured: boolean; error?: string }> {
  const res = await fetch('/api/whatsapp/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return res.json();
}
