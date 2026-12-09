import { ASSISTANTS, getAssistantById, pickText, ZENOVA_LOGO_URL } from '../../constants';
import type { AppState } from '../../state/appStore';
import { renderUnifiedSelect } from '../components/unifiedSelect';
import { esc } from '../helpers';

function getVoiceStateLabel(state: AppState): string {
  const { voiceState, lang } = state;
  const map: Record<AppState['voiceState'], { ar: string; en: string }> = {
    idle: { ar: 'جاهز للاستماع — اضغط للتحدث', en: 'Ready to listen — Tap to speak' },
    connecting: { ar: 'جاري الاتصال بـ Gemini Live...', en: 'Connecting to Gemini Live...' },
    listening: { ar: 'يستمع إليك الآن — تحدث بحرية...', en: 'Listening — Speak naturally...' },
    thinking: { ar: 'يفكر في الإجابة...', en: 'Thinking...' },
    speaking: { ar: 'يتحدث الآن — يمكنك المقاطعة في أي لحظة', en: 'Speaking — Interrupt anytime' },
  };
  return pickText(lang, map[voiceState].ar, map[voiceState].en);
}

function renderPendingActionsHtml(state: AppState): string {
  if (!state.pendingActions.length) return '';
  const { lang } = state;
  return `
    <div class="mt-5 space-y-2.5 text-start">
      ${state.pendingActions
        .map((action) => {
          const title =
            action.name === 'prepare_whatsapp'
              ? pickText(lang, 'مسودة رسالة واتساب جاهزة للمراجعة', 'WhatsApp Draft Ready for Approval')
              : action.name === 'prepare_email'
                ? pickText(lang, 'مسودة بريد إلكتروني جاهزة', 'Email Draft Ready')
                : pickText(lang, 'مهمة مقترحة للحفظ', 'Suggested Task Ready');
          const summary =
            action.name === 'prepare_whatsapp'
              ? `${action.args.recipientName || ''} ${action.args.recipientPhone || ''}: ${action.args.messageText || ''}`
              : action.name === 'prepare_email'
                ? `${action.args.subject || ''}: ${(action.args.body || '').slice(0, 120)}`
                : `${action.args.title || ''} (${action.args.category || 'task'})`;
          return `
            <div class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0 flex-1">
                <div class="text-xs font-bold text-indigo-700 dark:text-indigo-300">${esc(title)}</div>
                <div class="text-sm opacity-90 truncate">${esc(summary)}</div>
              </div>
              <div class="flex items-center gap-2">
                <button data-action="execute-tool-action" data-id="${esc(action.id)}" class="zenova-glow-btn px-3.5 py-1.5 text-xs font-bold">
                  ${pickText(lang, 'مراجعة وتنفيذ', 'Review & Run')}
                </button>
                <button data-action="dismiss-tool-action" data-id="${esc(action.id)}" class="zenova-btn-3d px-3 py-1.5 text-xs font-semibold">
                  ${pickText(lang, 'إغلاق', 'Dismiss')}
                </button>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

export function renderHomeView(state: AppState): string {
  const { lang, voiceState, audioLevel, activeAssistantId } = state;
  const activeAssistant = getAssistantById(activeAssistantId);
  const isLive = voiceState !== 'idle';
  const scale = isLive ? (1 + audioLevel * 0.22).toFixed(3) : '1';
  const liveLines = [
    ...state.liveHistory.slice(-4),
    ...(state.liveInputBuffer
      ? [{ speaker: 'user' as const, text: state.liveInputBuffer }]
      : []),
    ...(state.liveOutputBuffer
      ? [{ speaker: 'assistant' as const, text: state.liveOutputBuffer }]
      : []),
  ];

  return `
    <div class="max-w-6xl mx-auto px-4 py-6 md:py-10 space-y-8">
      <!-- Central Hero Voice Hub -->
      <section class="zenova-glass zenova-card-3d p-6 md:p-11 relative overflow-hidden">
        <div class="absolute -top-28 -end-28 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-35" style="background: var(--zenova-primary)"></div>
        <div class="absolute -bottom-28 -start-28 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-30" style="background: var(--zenova-secondary)"></div>

        <div class="relative z-10 flex flex-col items-center text-center">
          <div class="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full zenova-glass-strong text-xs font-semibold mb-5">
            <img src="${ZENOVA_LOGO_URL}" alt="ZENOVA" referrerpolicy="no-referrer" class="w-5 h-5 rounded-md object-cover" />
            <span class="zenova-gradient-text font-display tracking-wider font-bold">ZENOVA · زينوفا</span>
            <span class="zenova-muted">|</span>
            <span class="zenova-muted">${pickText(lang, 'منصة المساعد الذكي الشخصي', 'Personal AI Platform')}</span>
          </div>

          <h1 class="text-3xl sm:text-5xl font-extrabold font-display tracking-tight mb-2.5">
            <span class="zenova-gradient-text">ZENOVA</span>
            <span class="mx-2 opacity-35">|</span>
            <span>زينوفا</span>
          </h1>
          <p class="text-sm sm:text-base font-semibold text-indigo-700 dark:text-indigo-300 mb-2 font-display tracking-wide">
            Your Voice. Your Intelligence. Your World.
          </p>
          <p class="max-w-2xl text-sm sm:text-base zenova-muted mb-8 leading-relaxed">
            ${pickText(
              lang,
              'مساعدك الذكي الذي يستمع إليك، يفهمك باللهجة العربية أو الإنجليزية، ويتفاعل معك فورًا لإنجاز مهامك اليومية بواجهة عصرية متطورة.',
              'Your intelligent personal assistant that listens, understands Arabic & English naturally, and helps accomplish your daily workflow seamlessly.',
            )}
          </p>

          <!-- Central Interactive 3D Voice Orb -->
          <div class="relative flex items-center justify-center my-3">
            ${
              isLive
                ? `<div class="absolute w-48 h-48 rounded-full border-2 border-indigo-400/50 zenova-pulse-ring pointer-events-none"></div>
                   <div class="absolute w-56 h-56 rounded-full border border-purple-400/35 zenova-pulse-ring pointer-events-none" style="animation-delay: 0.7s"></div>`
                : `<div class="absolute w-44 h-44 rounded-full pointer-events-none opacity-45 blur-xl" style="background: radial-gradient(circle, ${activeAssistant.accentHex}55, transparent 70%)"></div>`
            }
            <button
              data-action="toggle-live-voice"
              style="transform: scale(${scale}); border-color: ${activeAssistant.accentHex}; box-shadow: 0 20px 44px -10px ${activeAssistant.accentHex}66, inset 0 2px 0 rgba(255,255,255,0.35), inset 0 -4px 10px rgba(2,6,23,0.45);"
              class="relative w-36 h-36 sm:w-42 sm:h-42 rounded-full border-2 flex flex-col items-center justify-center gap-2 transition-transform duration-150 ${
                isLive
                  ? 'bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white'
                  : 'zenova-glass-strong hover:scale-[1.03]'
              }"
              aria-label="Toggle live voice"
            >
              <img
                src="${activeAssistant.avatar}"
                alt="${esc(activeAssistant.nameEn)}"
                referrerpolicy="no-referrer"
                class="w-16 h-16 rounded-full object-cover border-2 border-white/40 shadow-lg"
              />
              <span class="text-xs font-extrabold tracking-wide">
                ${
                  isLive
                    ? pickText(lang, 'إيقاف الصوت', 'Stop Voice')
                    : pickText(lang, 'ابدأ التحدث', 'Start Voice')
                }
              </span>
            </button>
          </div>

          <!-- Voice Status & Quick Action Bar -->
          <div class="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold zenova-glass-strong">
              <span class="w-2.5 h-2.5 rounded-full ${
                voiceState === 'listening'
                  ? 'bg-emerald-500 animate-pulse'
                  : voiceState === 'speaking'
                    ? 'bg-sky-500 animate-ping'
                    : voiceState === 'thinking' || voiceState === 'connecting'
                      ? 'bg-amber-500 animate-pulse'
                      : 'bg-slate-400'
              }"></span>
              ${esc(getVoiceStateLabel(state))}
            </span>
            ${
              voiceState === 'speaking'
                ? `<button data-action="interrupt-voice" class="px-4 py-1.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 transition">
                    ${pickText(lang, 'مقاطعة المساعد', 'Interrupt')}
                  </button>`
                : ''
            }
            ${
              liveLines.length > 0
                ? `<button data-action="save-live-to-history" class="px-4 py-1.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 transition">
                    ${pickText(lang, 'حفظ الحوار في السجل', 'Save to History')}
                  </button>`
                : ''
            }
            <button data-nav="chat" class="zenova-btn-3d px-4 py-1.5 rounded-full text-xs font-bold">
              ${pickText(lang, 'المحادثة الكتابية', 'Open Text Chat')}
            </button>
          </div>

          <!-- Live Spoken Transcript Surface -->
          <div class="w-full max-w-2xl mt-6 zenova-glass-strong zenova-subcard-3d p-4 sm:p-5 text-start min-h-[116px] max-h-56 overflow-y-auto space-y-2.5">
            ${
              liveLines.length === 0
                ? `<div class="text-sm zenova-muted text-center py-5">
                    ${pickText(
                      lang,
                      `المساعد النشط: ${activeAssistant.nameAr} (${activeAssistant.roleAr}). اضغط على الدائرة بالأعلى للتحدث مباشرة بالعربية أو اليمنية أو السعودية أو الإنجليزية.`,
                      `Active assistant: ${activeAssistant.nameEn} (${activeAssistant.roleEn}). Tap the orb above to start speaking naturally.`,
                    )}
                  </div>`
                : liveLines
                    .map(
                      (line) => `
                    <div class="text-sm leading-relaxed ${
                      line.speaker === 'user' ? 'text-sky-800 dark:text-sky-300' : 'text-purple-800 dark:text-purple-200'
                    }">
                      <span class="font-bold">${
                        line.speaker === 'user'
                          ? pickText(lang, 'أنت:', 'You:')
                          : `${pickText(lang, activeAssistant.nameAr, activeAssistant.nameEn)}:`
                      }</span>
                      <span> ${esc(line.text)}</span>
                    </div>
                  `,
                    )
                    .join('')
            }
          </div>

          <div class="w-full max-w-2xl">
            ${renderPendingActionsHtml(state)}
          </div>

          <!-- Quick 5-Assistant Switcher -->
          <div class="w-full max-w-4xl mt-7">
            <div class="text-xs font-bold zenova-muted mb-3">
              ${pickText(lang, 'تبديل المساعد الافتراضي فورًا:', 'Switch Virtual Assistant:')}
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
              ${ASSISTANTS.map((a) => {
                const selected = a.id === activeAssistantId;
                return `
                  <button
                    data-action="select-assistant"
                    data-assistant="${a.id}"
                    class="zenova-subcard-3d flex items-center gap-2.5 p-2.5 text-start transition ${
                      selected
                        ? 'zenova-glow-btn border-transparent'
                        : 'zenova-glass-strong zenova-hover-lift'
                    }"
                  >
                    <img src="${a.avatar}" alt="${esc(a.nameEn)}" referrerpolicy="no-referrer" class="w-9 h-9 rounded-xl object-cover shrink-0 border border-white/25" />
                    <div class="min-w-0">
                      <div class="text-xs font-bold truncate">${pickText(lang, a.nameAr, a.nameEn)}</div>
                      <div class="text-[10px] ${selected ? 'text-white/85' : 'zenova-muted'} truncate font-mono-num">${a.voiceName}</div>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </section>

      <!-- Quick Capabilities & Navigation Grid -->
      <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <button data-nav="chat" class="zenova-glass zenova-subcard-3d zenova-hover-lift p-5 text-start group">
          <div class="text-[11px] font-bold text-blue-700 dark:text-blue-400 mb-1.5 font-display">Gemini 4 · Web Search</div>
          <div class="text-base font-bold mb-1.5 group-hover:text-blue-700 dark:group-hover:text-blue-300">${pickText(lang, 'المحادثة والبحث', 'Chat & Web Search')}</div>
          <p class="text-xs zenova-muted leading-relaxed">${pickText(lang, 'محادثة كتابية ذكية، تلخيص PDF، وتحليل الصور.', 'Smart text chat, PDF summaries, and image analysis.')}</p>
        </button>

        <button data-nav="translate" class="zenova-glass zenova-subcard-3d zenova-hover-lift p-5 text-start group">
          <div class="text-[11px] font-bold text-cyan-700 dark:text-cyan-400 mb-1.5">${pickText(lang, 'عربي · لهجات · إنجليزي', 'Instant Translator')}</div>
          <div class="text-base font-bold mb-1.5 group-hover:text-cyan-700 dark:group-hover:text-cyan-300">${pickText(lang, 'الترجمة الفورية', 'Live Translation')}</div>
          <p class="text-xs zenova-muted leading-relaxed">${pickText(lang, 'ترجمة بين الفصحى واليمنية والسعودية والإنجليزية مع النطق.', 'Translate between Arabic dialects and English with speech.')}</p>
        </button>

        <button data-nav="whatsapp" class="zenova-glass zenova-subcard-3d zenova-hover-lift p-5 text-start group">
          <div class="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mb-1.5 font-display">WhatsApp Assistant</div>
          <div class="text-base font-bold mb-1.5 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">${pickText(lang, 'مساعد واتساب الذكي', 'WhatsApp Assistant')}</div>
          <p class="text-xs zenova-muted leading-relaxed">${pickText(lang, 'تجهيز ومراجعة رسائل واتساب مع موافقتك قبل الإرسال.', 'Prepare and review WhatsApp messages with approval.')}</p>
        </button>

        <button data-nav="files" class="zenova-glass zenova-subcard-3d zenova-hover-lift p-5 text-start group">
          <div class="text-[11px] font-bold text-purple-700 dark:text-purple-400 mb-1.5">${pickText(lang, 'المهام والمحاسبة', 'Tasks & Accounting')}</div>
          <div class="text-base font-bold mb-1.5 group-hover:text-purple-700 dark:group-hover:text-purple-300">${pickText(lang, 'الجدول والمالية والملفات', 'Schedule, Finance & Files')}</div>
          <p class="text-xs zenova-muted leading-relaxed">${pickText(lang, 'إدارة المهام اليومية، الجدول، المحاسبة، وتحليل PDF.', 'Manage daily tasks, schedule, accounting, and PDFs.')}</p>
        </button>

        <button data-nav="developer" class="zenova-glass zenova-subcard-3d zenova-hover-lift p-5 text-start group">
          <div class="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 mb-1.5">${pickText(lang, 'المطور والسيرة الذاتية', 'Developer & Digital CV')}</div>
          <div class="text-base font-bold mb-1.5 group-hover:text-indigo-700 dark:group-hover:text-indigo-300">${esc(pickText(lang, state.developerProfile.fullNameAr, state.developerProfile.fullNameEn))}</div>
          <p class="text-xs zenova-muted leading-relaxed">${pickText(lang, 'السيرة الذاتية، الشهادات، المشاريع، ولوحة الإدارة.', 'Developer profile, certificates, projects, and admin.')}</p>
        </button>
      </section>
    </div>
  `;
}

export function renderVoiceStudioView(state: AppState): string {
  const { lang, voiceState, audioLevel, activeAssistantId } = state;
  const activeAssistant = getAssistantById(activeAssistantId);
  const isLive = voiceState !== 'idle';
  const bars = 24;

  return `
    <div class="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div class="zenova-glass zenova-card-3d p-6 md:p-8 text-center">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div class="text-start">
            <h2 class="text-2xl font-extrabold">${pickText(lang, 'استوديو المحادثة الصوتية المباشرة', 'Live Voice Studio')}</h2>
            <p class="text-xs zenova-muted mt-0.5">${pickText(lang, 'Gemini Live API — استماع مستمر ومقاطعة فورية باللغة العربية والإنجليزية', 'Gemini Live API — Continuous hands-free dialogue & instant interruption')}</p>
          </div>
          <div class="flex items-center gap-2.5 zenova-glass-strong zenova-subcard-3d px-3.5 py-2">
            <img src="${activeAssistant.avatar}" alt="${esc(activeAssistant.nameEn)}" referrerpolicy="no-referrer" class="w-10 h-10 rounded-full object-cover border border-indigo-400/40" />
            <div class="text-start">
              <div class="text-sm font-bold">${pickText(lang, activeAssistant.nameAr, activeAssistant.nameEn)}</div>
              <div class="text-[11px] zenova-muted font-mono-num">${activeAssistant.voiceName}</div>
            </div>
          </div>
        </div>

        <!-- Audio Waveform Bars -->
        <div class="zenova-glass-strong zenova-subcard-3d h-28 flex items-center justify-center gap-1.5 my-6 px-4">
          ${Array.from({ length: bars })
            .map((_, idx) => {
              const wave = isLive
                ? Math.max(18, Math.round((Math.sin(idx * 0.7 + Date.now() * 0.01) * 0.35 + 0.65) * (25 + audioLevel * 75)))
                : 14;
              return `<div class="w-2 rounded-full transition-all duration-75" style="height:${wave}px; background:${activeAssistant.accentHex}; opacity:${isLive ? 0.92 : 0.35}"></div>`;
            })
            .join('')}
        </div>

        <div class="text-sm font-bold mb-5 text-indigo-700 dark:text-indigo-300">${esc(getVoiceStateLabel(state))}</div>

        <div class="flex flex-wrap items-center justify-center gap-3 mb-7">
          <button data-action="toggle-live-voice" class="zenova-glow-btn px-7 py-3 text-sm font-bold">
            ${
              isLive
                ? pickText(lang, 'إيقاف الجلسة الصوتية', 'Stop Voice Session')
                : pickText(lang, 'بدء المحادثة الصوتية', 'Start Voice Conversation')
            }
          </button>
          ${
            isLive
              ? `<button data-action="interrupt-voice" class="px-5 py-3 rounded-2xl text-sm font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 transition">
                  ${pickText(lang, 'مقاطعة', 'Interrupt')}
                </button>`
              : ''
          }
          ${
            state.liveHistory.length > 0 || state.liveInputBuffer || state.liveOutputBuffer
              ? `<button data-action="save-live-to-history" class="px-4 py-3 rounded-2xl text-sm font-bold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 transition">
                  ${pickText(lang, 'حفظ في السجل', 'Save to History')}
                </button>`
              : ''
          }
          <button data-action="clear-live-transcript" class="zenova-btn-3d px-4 py-3 text-sm font-semibold">
            ${pickText(lang, 'مسح النص', 'Clear Transcript')}
          </button>
        </div>

        <!-- Speed & Unified Assistant Dropdown -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-start mb-6">
          <div class="zenova-glass-strong zenova-subcard-3d p-4">
            <div class="flex justify-between text-xs font-bold mb-2.5">
              <span>${pickText(lang, 'سرعة صوت المساعد', 'Voice Speed')}</span>
              <span class="font-mono-num text-indigo-700 dark:text-indigo-300">${state.voiceSpeed.toFixed(2)}x</span>
            </div>
            <input type="range" min="0.7" max="1.5" step="0.05" value="${state.voiceSpeed}" data-action="set-voice-speed" class="w-full accent-indigo-600 dark:accent-indigo-400" />
          </div>
          <div class="zenova-glass-strong zenova-subcard-3d p-4">
            <div class="text-xs font-bold mb-2">${pickText(lang, 'تبديل المساعد', 'Switch Assistant')}</div>
            ${renderUnifiedSelect({
              id: 'voice-assistant-select',
              value: activeAssistantId,
              action: 'select-assistant-select',
              fullWidth: true,
              ariaLabel: pickText(lang, 'تبديل المساعد', 'Switch Assistant'),
              options: ASSISTANTS.map((a) => ({
                value: a.id,
                label: pickText(lang, a.nameAr, a.nameEn),
                sublabel: a.voiceName,
                swatchColor: a.accentHex,
              })),
            })}
          </div>
        </div>

        ${
          isLive
            ? `<form data-form="live-hint" class="flex gap-2.5 mb-5">
                <input name="hint" type="text" placeholder="${pickText(lang, 'أرسل توجيهًا نصيًا أثناء المكالمة الصوتية...', 'Send a text cue into the live voice session...')}" class="zenova-input flex-1" />
                <button type="submit" class="zenova-glow-btn px-5 py-2.5 text-sm font-bold shrink-0">${pickText(lang, 'إرسال', 'Send')}</button>
              </form>`
            : ''
        }

        <!-- Transcript Log -->
        <div class="zenova-glass-strong zenova-subcard-3d p-4 text-start max-h-72 overflow-y-auto space-y-2.5">
          ${
            state.liveHistory.length === 0 && !state.liveInputBuffer && !state.liveOutputBuffer
              ? `<div class="text-sm zenova-muted text-center py-8">${pickText(lang, 'سيظهر هنا نص الحوار الصوتي فور بدء التحدث.', 'Spoken dialogue will appear here live.')}</div>`
              : [
                  ...state.liveHistory,
                  ...(state.liveInputBuffer ? [{ speaker: 'user', text: state.liveInputBuffer }] : []),
                  ...(state.liveOutputBuffer ? [{ speaker: 'assistant', text: state.liveOutputBuffer }] : []),
                ]
                  .map(
                    (entry) => `
                  <div class="p-3.5 rounded-2xl ${entry.speaker === 'user' ? 'bg-blue-500/12 border border-blue-500/25' : 'bg-purple-500/12 border border-purple-500/25'}">
                    <div class="text-xs font-bold mb-1 ${entry.speaker === 'user' ? 'text-sky-800 dark:text-sky-300' : 'text-purple-800 dark:text-purple-300'}">
                      ${entry.speaker === 'user' ? pickText(lang, 'أنت', 'You') : pickText(lang, activeAssistant.nameAr, activeAssistant.nameEn)}
                    </div>
                    <div class="text-sm">${esc(entry.text)}</div>
                  </div>
                `,
                  )
                  .join('')
          }
        </div>
        ${renderPendingActionsHtml(state)}
      </div>
    </div>
  `;
}

export function renderAssistantsView(state: AppState): string {
  const { lang, activeAssistantId } = state;
  return `
    <div class="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-extrabold">${pickText(lang, 'المساعدون الافتراضيون الخمسة', 'The Five Virtual Assistants')}</h2>
          <p class="text-sm zenova-muted">${pickText(lang, 'كل مساعد مرتبط بشخصية ذكاء اصطناعي وتعليمات وصوت حقيقي في Gemini Live API.', 'Each assistant uses a distinct AI persona, system prompt, and real Gemini Live voice.')}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        ${ASSISTANTS.map((a) => {
          const isSelected = a.id === activeAssistantId;
          const traits = lang === 'ar' ? a.traitsAr : a.traitsEn;
          return `
            <div class="zenova-glass zenova-card-3d zenova-hover-lift p-5 flex flex-col justify-between ${
              isSelected ? 'ring-2 ring-indigo-500/70' : ''
            }">
              <div>
                <div class="flex items-center gap-4 mb-4">
                  <img src="${a.avatar}" alt="${esc(a.nameEn)}" referrerpolicy="no-referrer" class="w-20 h-20 rounded-2xl object-cover border-2 shadow-lg" style="border-color: ${a.accentHex}" />
                  <div>
                    <div class="flex items-center gap-2">
                      <h3 class="text-xl font-bold">${pickText(lang, a.nameAr, a.nameEn)}</h3>
                      ${
                        isSelected
                          ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/40">${pickText(lang, 'نشط', 'Active')}</span>`
                          : ''
                      }
                    </div>
                    <div class="text-xs font-semibold text-indigo-700 dark:text-indigo-300">${pickText(lang, a.roleAr, a.roleEn)}</div>
                    <div class="text-[11px] zenova-muted mt-0.5 font-mono-num">${pickText(lang, 'الصوت:', 'Voice:')} ${a.voiceName}</div>
                  </div>
                </div>

                <p class="text-sm opacity-90 leading-relaxed mb-4">
                  ${esc(pickText(lang, a.descriptionAr, a.descriptionEn))}
                </p>

                <div class="flex flex-wrap gap-1.5 mb-5">
                  ${traits
                    .map(
                      (tr) =>
                        `<span class="px-2.5 py-1 rounded-full text-[11px] font-semibold zenova-glass-strong">${esc(tr)}</span>`,
                    )
                    .join('')}
                </div>
              </div>

              <div class="flex gap-2.5">
                <button data-action="select-assistant-and-voice" data-assistant="${a.id}" class="flex-1 zenova-glow-btn text-xs font-bold py-2.5 px-3">
                  ${pickText(lang, 'تحدث بالصوت', 'Talk Now')}
                </button>
                <button data-action="select-assistant-and-chat" data-assistant="${a.id}" class="flex-1 zenova-btn-3d text-xs font-bold py-2.5 px-3">
                  ${pickText(lang, 'محادثة نصية', 'Text Chat')}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Voice Calibration Card -->
      <div class="zenova-glass zenova-card-3d p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="zenova-glass-strong zenova-subcard-3d p-4">
          <div class="flex justify-between text-sm font-bold mb-2.5">
            <span>${pickText(lang, 'سرعة النطق الصوتي', 'Speech Speed')}</span>
            <span class="font-mono-num text-indigo-700 dark:text-indigo-300">${state.voiceSpeed.toFixed(2)}x</span>
          </div>
          <input type="range" min="0.7" max="1.5" step="0.05" value="${state.voiceSpeed}" data-action="set-voice-speed" class="w-full accent-indigo-600 dark:accent-indigo-400" />
        </div>
        <div class="zenova-glass-strong zenova-subcard-3d p-4">
          <div class="flex justify-between text-sm font-bold mb-2.5">
            <span>${pickText(lang, 'نبرة الصوت المفضلة (للمتصفح/التفضيلات)', 'Preferred Voice Pitch')}</span>
            <span class="font-mono-num text-purple-700 dark:text-purple-300">${state.voicePitch.toFixed(2)}</span>
          </div>
          <input type="range" min="0.7" max="1.3" step="0.05" value="${state.voicePitch}" data-action="set-voice-pitch" class="w-full accent-purple-600 dark:accent-purple-400" />
        </div>
      </div>
    </div>
  `;
}

export function renderLoginView(state: AppState): string {
  const { lang, user, isAdmin, developerProfile: p } = state;
  return `
    <div class="max-w-lg mx-auto px-4 py-12">
      <div class="zenova-glass zenova-card-3d p-8 md:p-10 text-center space-y-6 relative overflow-hidden">
        <div class="absolute -top-20 -end-20 w-48 h-48 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none"></div>
        <img src="${ZENOVA_LOGO_URL}" alt="ZENOVA" referrerpolicy="no-referrer" class="w-20 h-20 rounded-3xl mx-auto object-cover border-2 border-indigo-400/50 shadow-2xl" />

        <div class="space-y-1.5">
          <h2 class="text-3xl font-extrabold font-display zenova-gradient-text">ZENOVA | زينوفا</h2>
          <p class="text-xs font-semibold text-indigo-700 dark:text-indigo-300 font-display">Your Voice. Your Intelligence. Your World.</p>
          <p class="text-sm zenova-muted pt-1 leading-relaxed">
            ${pickText(
              lang,
              'سجّل الدخول بحسابك لحفظ المحادثات الصوتية والنصية، الذاكرة الشخصية، المهام، والملفات في السحابة، أو لإدارة منصة المطور.',
              'Sign in to securely sync your voice/text conversations, personal AI memory, tasks, and files, or access developer management.',
            )}
          </p>
        </div>

        ${
          user
            ? `<div class="zenova-glass-strong zenova-subcard-3d p-5 space-y-4 text-start">
                <div class="flex items-center justify-between gap-2">
                  <div>
                    <div class="text-xs text-emerald-700 dark:text-emerald-400 font-bold">${pickText(lang, 'تم تسجيل الدخول', 'Signed In')}</div>
                    <div class="text-base font-bold">${esc(user.displayName || 'ZENOVA User')}</div>
                    <div class="text-xs zenova-muted font-mono-num" dir="ltr">${esc(user.email || '')}</div>
                  </div>
                  <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${isAdmin ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300' : 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'}">
                    ${isAdmin ? pickText(lang, 'مطور ومشرف', 'Developer Admin') : pickText(lang, 'حساب مستخدم', 'User Account')}
                  </span>
                </div>
                <div class="flex flex-wrap gap-2 pt-1">
                  <button data-nav="chat" class="flex-1 zenova-glow-btn text-xs font-bold py-2.5 px-4">${pickText(lang, 'الذهاب للمحادثة', 'Open Chat')}</button>
                  ${isAdmin ? `<button data-nav="admin" class="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold py-2.5 px-4 rounded-xl transition">${pickText(lang, 'لوحة إدارة المطور', 'Admin Panel')}</button>` : ''}
                  <button data-action="google-signout" class="px-4 py-2.5 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-500/25 transition">${pickText(lang, 'تسجيل الخروج', 'Sign Out')}</button>
                </div>
              </div>`
            : `<div class="space-y-3">
                <button data-action="google-signin" class="w-full zenova-glow-btn text-sm font-bold py-3.5 px-6">
                  ${pickText(lang, 'تسجيل الدخول عبر Google', 'Continue with Google')}
                </button>
                <div class="text-[11px] zenova-muted">
                  ${pickText(
                    lang,
                    'يمكنك أيضًا تجربة المحادثة الصوتية والنصية مباشرة كضيف دون تسجيل دخول.',
                    'You can also try voice and text chat immediately as a guest.',
                  )}
                </div>
              </div>`
        }

        <div class="pt-4 border-t border-slate-300/70 dark:border-white/10 text-xs zenova-muted">
          ${pickText(lang, 'منصة ذكاء اصطناعي من تطوير:', 'AI Platform developed by:')}
          <button data-nav="developer" class="font-bold text-indigo-700 dark:text-indigo-300 hover:underline mx-1">${esc(pickText(lang, p.fullNameAr, p.fullNameEn))}</button>
        </div>
      </div>
    </div>
  `;
}
