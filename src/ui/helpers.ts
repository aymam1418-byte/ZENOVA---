import type { LanguageCode } from '../types';

export function esc(input: unknown): string {
  const str = input === null || input === undefined ? '' : String(input);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDateTime(ms: number, lang: LanguageCode): string {
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString();
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

export function validateEmailAddress(email: string): {
  valid: boolean;
  warningAr?: string;
  warningEn?: string;
} {
  const trimmed = email.trim();
  if (!trimmed) {
    return {
      valid: false,
      warningAr: 'يرجى إدخال البريد الإلكتروني.',
      warningEn: 'Please enter an email address.',
    };
  }
  if (trimmed.toLowerCase().endsWith('.con')) {
    return {
      valid: false,
      warningAr:
        'تنبيه: البريد ينتهي بـ (.con) بدلاً من (.com) — يرجى مراجعته وتصحيحه قبل النشر إن لم يكن مقصودًا.',
      warningEn:
        'Warning: Email ends with ".con" instead of ".com" — please verify or correct before publishing.',
    };
  }
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!re.test(trimmed)) {
    return {
      valid: false,
      warningAr: 'صيغة البريد الإلكتروني غير صحيحة.',
      warningEn: 'Invalid email address format.',
    };
  }
  return { valid: true };
}

export function formatRichText(text: string): string {
  const escaped = esc(text);
  // Basic bold **text** and line breaks
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-extrabold">$1</strong>')
    .replace(/\n/g, '<br />');
}
