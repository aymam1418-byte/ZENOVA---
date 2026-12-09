import { buildDeveloperWhatsAppUrl, pickText, ZENOVA_LOGO_URL } from '../../constants';
import type { AppearanceSettings, LanguageCode } from '../../types';
import { esc } from '../helpers';

export function renderBottomTicker(
  app: AppearanceSettings,
  lang: LanguageCode,
  isPreview = false,
): string {
  if (!app.tickerEnabled && !isPreview) return '';

  const duration =
    app.tickerSpeed === 'slow' ? '52s' : app.tickerSpeed === 'fast' ? '20s' : '34s';
  const waUrl = buildDeveloperWhatsAppUrl(app.tickerWhatsapp);

  const inlineStyle = isPreview
    ? `background: linear-gradient(90deg, ${esc(app.tickerBgStart)} 0%, ${esc(app.primaryColor)} 45%, ${esc(app.tickerBgEnd)} 80%, ${esc(app.tickerBgStart)} 100%); --zenova-ticker-duration: ${duration};`
    : `--zenova-ticker-duration: ${duration};`;

  const segmentHtml = `
    <div class="flex items-center gap-6 px-4 shrink-0 text-xs sm:text-[13px] font-medium whitespace-nowrap">
      <span dir="rtl" class="inline-flex items-center gap-1.5 font-semibold text-sky-200">
        <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${esc(app.accentColor)}"></span>
        <span>${esc(app.tickerTaglineAr)}</span>
      </span>
      <span class="text-sky-300/60" aria-hidden="true">◆</span>
      <span dir="ltr" class="font-display text-indigo-100">${esc(app.tickerTaglineEn)}</span>
      <span class="text-sky-300/60" aria-hidden="true">◆</span>
      <button type="button" data-nav="developer" class="inline-flex items-center gap-1.5 text-white hover:text-sky-200 transition font-bold underline-offset-4 hover:underline">
        <span dir="rtl">${pickText(lang, 'تطوير:', 'Developed by:')}</span>
        <span dir="auto">${esc(app.tickerDevName)}</span>
      </button>
      <span class="text-sky-300/60" aria-hidden="true">•</span>
      <a href="mailto:${esc(app.tickerEmail)}" dir="ltr" class="inline-flex items-center gap-1.5 text-sky-200 hover:text-white transition font-semibold">
        <span>✉</span>
        <span>${esc(app.tickerEmail)}</span>
      </a>
      <span class="text-sky-300/60" aria-hidden="true">•</span>
      <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" dir="ltr" class="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 transition font-bold">
        <span>💬 WhatsApp:</span>
        <span>${esc(app.tickerWhatsapp)}</span>
      </a>
    </div>
  `;

  return `
    <div
      class="zenova-ticker-bar ${
        isPreview
          ? 'relative rounded-2xl overflow-hidden border border-sky-400/35'
          : 'fixed bottom-0 inset-x-0 z-30 no-print'
      }"
      style="${inlineStyle}"
      role="region"
      aria-label="${pickText(lang, 'شريط معلومات منصة زينوفا والمطور', 'ZENOVA & Developer Ticker')}"
    >
      <div class="flex items-center h-10 sm:h-11 px-2.5 sm:px-4 gap-2.5">
        <button
          type="button"
          data-nav="developer"
          class="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 text-white text-[11px] font-bold font-display shrink-0 transition"
        >
          <img src="${ZENOVA_LOGO_URL}" alt="ZENOVA" referrerpolicy="no-referrer" class="w-4 h-4 rounded object-cover" />
          <span>ZENOVA</span>
        </button>

        <div class="zenova-ticker-viewport flex-1 min-w-0">
          <div class="zenova-ticker-track">
            ${segmentHtml}
            ${segmentHtml}
          </div>
        </div>

        ${
          !isPreview
            ? `<button
                type="button"
                data-nav="settings"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 text-sky-100 text-[11px] font-bold shrink-0 transition whitespace-nowrap"
                title="${pickText(lang, 'تخصيص الألوان والشريط', 'Customize Appearance & Ticker')}"
              >
                <span>🎨</span>
                <span class="hidden md:inline">${pickText(lang, 'المظهر', 'Theme')}</span>
              </button>`
            : `<span class="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-white/15 border border-white/20 text-sky-100 shrink-0">
                ${app.tickerEnabled ? pickText(lang, 'مُفعّل', 'ON') : pickText(lang, 'مخفي', 'OFF')}
              </span>`
        }
      </div>
    </div>
  `;
}
