import {
  buildDeveloperWhatsAppUrl,
  pickText,
  ZENOVA_LOGO_URL,
} from '../../constants';
import type { DeveloperProfileData, LanguageCode } from '../../types';
import { esc } from '../helpers';

export function renderSiteFooter(
  profile: DeveloperProfileData,
  lang: LanguageCode,
): string {
  const currentYear = new Date().getFullYear();
  const devWaUrl = buildDeveloperWhatsAppUrl(profile.whatsappNumber);
  const copyrightText =
    lang === 'ar'
      ? `© ${currentYear} ZENOVA — جميع الحقوق محفوظة لـ ZENOVA.`
      : `© ${currentYear} ZENOVA — All Rights Reserved.`;

  return `
    <footer
      class="zenova-glass border-t border-slate-300/70 dark:border-white/10 mt-12 py-7 px-4 sm:px-6"
      dir="${lang === 'ar' ? 'rtl' : 'ltr'}"
    >
      <div class="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-start">
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <img src="${ZENOVA_LOGO_URL}" alt="ZENOVA" referrerpolicy="no-referrer" class="w-6 h-6 rounded-lg object-cover border border-indigo-400/40 shadow-sm" />
            <span class="font-display font-extrabold zenova-gradient-text">ZENOVA | زينوفا</span>
            <span class="text-xs zenova-muted">— Your Voice. Your Intelligence. Your World.</span>
          </div>
          <div class="text-xs text-slate-700 dark:text-slate-300">
            ${pickText(lang, 'تطوير وبرمجة:', 'Developed & Engineered by:')}
            <button type="button" data-nav="developer" class="font-bold text-indigo-700 dark:text-indigo-300 hover:underline mx-1">
              ${esc(pickText(lang, profile.fullNameAr, profile.fullNameEn))}
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-2.5 text-xs">
          <a href="${esc(devWaUrl)}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl bg-emerald-600/15 dark:bg-emerald-600/20 border border-emerald-500/35 text-emerald-800 dark:text-emerald-300 font-bold hover:bg-emerald-600/25 transition">
            ${pickText(lang, 'تواصل مع مطور المنصة', 'WhatsApp Developer')} (${esc(profile.whatsappNumber)})
          </a>
          <a href="mailto:${esc(profile.email)}" class="zenova-btn-3d px-3.5 py-2 font-bold">
            ${pickText(lang, 'راسل المطور', 'Email')} (${esc(profile.email)})
          </a>
        </div>
      </div>

      <div class="max-w-7xl mx-auto my-5 h-px bg-gradient-to-r from-transparent via-indigo-500/35 to-transparent" aria-hidden="true"></div>

      <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-start">
        <p class="text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-slate-200 tracking-wide" data-testid="zenova-copyright">
          ${esc(copyrightText)}
        </p>
        <div class="text-[11px] zenova-muted font-display">
          ZENOVA AI Platform
        </div>
      </div>
    </footer>
  `;
}
