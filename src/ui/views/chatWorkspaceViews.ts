import {
  APPEARANCE_PRESETS,
  ASSISTANTS,
  buildDeveloperWhatsAppUrl,
  DESIGN_MODELS,
  getAssistantById,
  pickText,
} from '../../constants';
import type { AppState } from '../../state/appStore';
import type { AppearanceSettings, ChatAttachment, LanguageCode } from '../../types';
import { renderBottomTicker } from '../components/bottomTicker';
import { renderUnifiedSelect } from '../components/unifiedSelect';
import { esc, formatBytes, formatDateTime, formatRichText } from '../helpers';

export function renderChatView(
  state: AppState,
  draftAttachments: ChatAttachment[],
): string {
  const { lang, chatMessages, activeAssistantId, chatBusy } = state;
  const activeAssistant = getAssistantById(activeAssistantId);

  return `
    <div class="max-w-5xl mx-auto px-4 py-6 flex flex-col h-[calc(100vh-145px)] min-h-[540px] gap-4">
      <!-- Chat Top Bar -->
      <div class="zenova-glass zenova-subcard-3d p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 relative z-20">
        <div class="flex items-center gap-3">
          <img src="${activeAssistant.avatar}" alt="${esc(activeAssistant.nameEn)}" referrerpolicy="no-referrer" class="w-11 h-11 rounded-2xl object-cover border-2 shadow-md" style="border-color: ${activeAssistant.accentHex}" />
          <div>
            <div class="text-sm font-extrabold flex items-center gap-2">
              <span>${pickText(lang, activeAssistant.nameAr, activeAssistant.nameEn)}</span>
              <span class="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold font-display">Gemini 4</span>
            </div>
            <div class="text-[11px] zenova-muted">${pickText(lang, activeAssistant.roleAr, activeAssistant.roleEn)}</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          ${renderUnifiedSelect({
            id: 'chat-assistant-select',
            value: activeAssistantId,
            action: 'select-assistant-select',
            compact: true,
            alignMenu: 'end',
            ariaLabel: pickText(lang, 'اختر المساعد', 'Select Assistant'),
            options: ASSISTANTS.map((a) => ({
              value: a.id,
              label: pickText(lang, a.nameAr, a.nameEn),
              sublabel: a.voiceName,
              swatchColor: a.accentHex,
            })),
          })}

          <button data-action="toggle-search-grounding" class="zenova-btn-3d px-3 py-1.5 text-xs font-bold ${
            state.enableSearchGrounding
              ? '!border-sky-500/50 text-sky-800 dark:text-sky-300'
              : 'opacity-75'
          }">
            ${pickText(lang, 'بحث الويب:', 'Web Search:')} ${state.enableSearchGrounding ? pickText(lang, 'مفعّل', 'ON') : pickText(lang, 'معطّل', 'OFF')}
          </button>

          <button data-action="new-conversation" class="zenova-btn-3d px-3 py-1.5 text-xs font-bold">
            ${pickText(lang, '+ محادثة جديدة', '+ New Chat')}
          </button>
        </div>
      </div>

      <!-- Messages Container -->
      <div id="zenova-chat-scroll" class="flex-1 zenova-glass zenova-card-3d p-4 sm:p-6 overflow-y-auto space-y-4">
        ${
          chatMessages.length === 0
            ? `<div class="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8 space-y-4">
                <img src="${activeAssistant.avatar}" alt="${esc(activeAssistant.nameEn)}" referrerpolicy="no-referrer" class="w-20 h-20 rounded-3xl object-cover border-2 border-indigo-400/50 shadow-2xl" />
                <h3 class="text-lg font-extrabold">${pickText(lang, `أهلاً بك! أنا ${activeAssistant.nameAr}`, `Hello! I am ${activeAssistant.nameEn}`)}</h3>
                <p class="text-sm zenova-muted leading-relaxed">
                  ${pickText(
                    lang,
                    'اكتب طلبك بالعربية الفصحى أو اللهجة اليمنية أو السعودية أو الإنجليزية، أو أرفق ملف PDF أو صورة لتحليله بدقة.',
                    'Type in Arabic (Fusha, Yemeni, Saudi) or English, or attach a PDF/image for deep contextual analysis.',
                  )}
                </p>
                <div class="flex flex-wrap justify-center gap-2">
                  ${[
                    pickText(lang, 'جهز رسالة واتساب لموعد اجتماع غدًا', 'Draft a WhatsApp message for tomorrow meeting'),
                    pickText(lang, 'أنشئ مهمة مراجعة الحسابات الشهرية', 'Create a monthly accounting review task'),
                    pickText(lang, 'ترجم إلى الإنجليزية بلهجة احترافية', 'Translate to professional Arabic'),
                    pickText(lang, 'ابحث عن أحدث تطورات الذكاء الاصطناعي', 'Search latest AI advancements'),
                  ]
                    .map(
                      (prompt) =>
                        `<button data-action="quick-chat-prompt" data-prompt="${esc(prompt)}" class="zenova-btn-3d px-3.5 py-2 text-xs font-semibold">${esc(prompt)}</button>`,
                    )
                    .join('')}
                </div>
              </div>`
            : chatMessages
                .map((m) => {
                  const isUser = m.role === 'user';
                  return `
                    <div class="flex ${isUser ? 'justify-end' : 'justify-start'}">
                      <div class="max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 ${
                        isUser
                          ? 'zenova-glow-btn !rounded-2xl !transform-none !filter-none cursor-auto'
                          : 'zenova-glass-strong zenova-subcard-3d'
                      }">
                        ${
                          m.attachmentNames && m.attachmentNames.length > 0
                            ? `<div class="flex flex-wrap gap-1.5 mb-2">
                                ${m.attachmentNames
                                  .map(
                                    (n) =>
                                      `<span class="px-2 py-0.5 rounded-lg text-[11px] ${isUser ? 'bg-white/20 border border-white/30 text-white' : 'bg-slate-200/80 dark:bg-black/25 border border-slate-300/70 dark:border-white/15'}">📎 ${esc(n)}</span>`,
                                  )
                                  .join('')}
                              </div>`
                            : ''
                        }
                        <div class="text-sm leading-relaxed">${formatRichText(m.content)}</div>
                        ${
                          m.sources && m.sources.length > 0
                            ? `<div class="mt-2.5 pt-2 border-t ${isUser ? 'border-white/20' : 'border-slate-300/60 dark:border-white/10'} flex flex-wrap gap-1.5">
                                ${m.sources
                                  .map(
                                    (s) =>
                                      `<a href="${esc(s.uri)}" target="_blank" rel="noopener noreferrer" class="text-[11px] px-2.5 py-0.5 rounded-lg ${isUser ? 'bg-white/20 text-white' : 'bg-sky-500/15 text-sky-800 dark:text-sky-300'} hover:underline">🔗 ${esc(s.title || s.uri)}</a>`,
                                  )
                                  .join('')}
                              </div>`
                            : ''
                        }
                        ${
                          m.toolActions && m.toolActions.length > 0
                            ? `<div class="mt-3 space-y-2">
                                ${m.toolActions
                                  .map(
                                    (act) => `
                                    <div class="p-2.5 rounded-xl bg-slate-200/75 dark:bg-black/30 border border-indigo-500/35 flex items-center justify-between gap-2">
                                      <span class="text-xs font-semibold text-indigo-800 dark:text-indigo-300">${esc(act.name)}: ${esc(act.args.title || act.args.subject || act.args.messageText || '')}</span>
                                      <button data-action="execute-tool-action" data-id="${esc(act.id)}" class="zenova-glow-btn px-3 py-1 text-[11px] font-bold">
                                        ${act.executed ? pickText(lang, 'تم الفتح/الحفظ', 'Done') : pickText(lang, 'تأكيد وتنفيذ', 'Approve')}
                                      </button>
                                    </div>
                                  `,
                                  )
                                  .join('')}
                              </div>`
                            : ''
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
        ${
          chatBusy
            ? `<div class="flex justify-start">
                <div class="zenova-glass-strong zenova-subcard-3d px-4 py-3 text-xs font-bold text-indigo-700 dark:text-indigo-300 animate-pulse">
                  ${pickText(lang, 'زينوفا تحلل الرسالة وتجهز الرد...', 'ZENOVA is analyzing & preparing a response...')}
                </div>
              </div>`
            : ''
        }
      </div>

      <!-- Attachment Chips + Sleek Composer -->
      <div class="zenova-glass zenova-subcard-3d p-3 space-y-2">
        ${
          draftAttachments.length > 0
            ? `<div class="flex flex-wrap gap-2 px-1">
                ${draftAttachments
                  .map(
                    (att, idx) => `
                    <span class="inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs zenova-glass-strong font-semibold">
                      <span>📎 ${esc(att.name)} (${formatBytes(att.sizeBytes)})</span>
                      <button data-action="remove-chat-attachment" data-index="${idx}" class="text-rose-600 dark:text-rose-400 hover:text-rose-700 font-bold">×</button>
                    </span>
                  `,
                  )
                  .join('')}
              </div>`
            : ''
        }

        <form data-form="chat-send" class="flex items-center gap-2">
          <label class="zenova-btn-3d p-2.5 cursor-pointer text-xs font-semibold shrink-0" title="${pickText(lang, 'إرفاق ملف أو صورة أو PDF', 'Attach file, image, or PDF')}">
            📎
            <input type="file" data-action="attach-chat-file" accept="image/*,application/pdf,text/*,audio/*" multiple class="hidden" />
          </label>
          <button type="button" data-action="dictate-to-chat" class="zenova-btn-3d p-2.5 text-xs font-semibold shrink-0" title="${pickText(lang, 'إملاء صوتي', 'Voice dictate')}">
            🎙️
          </button>
          <input
            id="zenova-chat-input"
            name="message"
            type="text"
            autocomplete="off"
            placeholder="${pickText(lang, 'اكتب رسالتك أو سؤالك هنا...', 'Type your message or question here...')}"
            class="zenova-input flex-1"
          />
          <button type="submit" ${chatBusy ? 'disabled' : ''} class="zenova-glow-btn text-xs sm:text-sm font-bold px-5 py-2.5 disabled:opacity-50 shrink-0">
            ${pickText(lang, 'إرسال', 'Send')}
          </button>
        </form>
      </div>
    </div>
  `;
}

export function renderHistoryView(state: AppState, searchQuery: string): string {
  const { lang, user, conversations, memories } = state;
  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? conversations.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          (c.preview || '').toLowerCase().includes(q),
      )
    : conversations;

  return `
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-2xl font-extrabold">${pickText(lang, 'سجل المحادثات والذاكرة الذكية', 'Conversation History & Memory')}</h2>
          <p class="text-xs zenova-muted mt-0.5">${pickText(lang, 'استرجاع المحادثات السابقة، البحث، إعادة التسمية، وإدارة الذاكرة الشخصية بموافقتك.', 'Search, resume, rename, or delete saved chats and manage consented AI memory.')}</p>
        </div>
        ${
          !user
            ? `<button data-action="google-signin" class="zenova-glow-btn text-xs font-bold px-5 py-2.5">
                ${pickText(lang, 'تسجيل الدخول لحفظ المحادثات', 'Sign in to Sync History')}
              </button>`
            : ''
        }
      </div>

      ${
        !user
          ? `<div class="zenova-glass zenova-card-3d p-8 text-center space-y-3">
              <div class="text-base font-bold">${pickText(lang, 'سجّل الدخول بحساب Google لحفظ واسترجاع محادثاتك وذاكرتك بأمان في السحابة.', 'Sign in with Google to securely store and resume your conversations and personal AI memory.')}</div>
            </div>`
          : `
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Conversations List -->
            <div class="lg:col-span-2 zenova-glass zenova-card-3d p-5 sm:p-6 space-y-4">
              <div class="flex items-center gap-2.5">
                <input
                  type="search"
                  value="${esc(searchQuery)}"
                  data-action="search-conversations"
                  placeholder="${pickText(lang, 'ابحث في سجل المحادثات...', 'Search conversations...')}"
                  class="zenova-input flex-1"
                />
                <button data-action="new-conversation-nav" class="zenova-glow-btn px-4 py-2.5 text-xs font-bold shrink-0">
                  ${pickText(lang, '+ جديد', '+ New')}
                </button>
              </div>

              ${
                filtered.length === 0
                  ? `<div class="text-sm zenova-muted text-center py-8">${pickText(lang, 'لا توجد محادثات محفوظة مطابقة.', 'No matching saved conversations.')}</div>`
                  : `<div class="space-y-2.5">
                      ${filtered
                        .map((conv) => {
                          const a = getAssistantById(conv.assistantId);
                          return `
                            <div class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-wrap items-center justify-between gap-3">
                              <div class="min-w-0 flex-1">
                                <div class="flex items-center gap-2 mb-1">
                                  <span class="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold">${pickText(lang, a.nameAr, a.nameEn)}</span>
                                  <span class="text-sm font-bold truncate">${esc(conv.title)}</span>
                                </div>
                                <div class="text-xs zenova-muted truncate">${esc(conv.preview || '...')}</div>
                                <div class="text-[11px] zenova-muted mt-1 font-mono-num">${formatDateTime(conv.updatedAtMs, lang)} · ${conv.messageCount} ${pickText(lang, 'رسالة', 'msgs')}</div>
                              </div>
                              <div class="flex items-center gap-1.5">
                                <button data-action="open-conversation" data-id="${esc(conv.id)}" class="zenova-glow-btn px-3 py-1.5 text-xs font-semibold">${pickText(lang, 'فتح', 'Open')}</button>
                                <button data-action="rename-conversation" data-id="${esc(conv.id)}" data-title="${esc(conv.title)}" class="zenova-btn-3d px-2.5 py-1.5 text-xs font-semibold">${pickText(lang, 'تسمية', 'Rename')}</button>
                                <button data-action="delete-conversation" data-id="${esc(conv.id)}" class="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-500/25 transition">${pickText(lang, 'حذف', 'Delete')}</button>
                              </div>
                            </div>
                          `;
                        })
                        .join('')}
                    </div>`
              }
            </div>

            <!-- Consented AI Memory Manager -->
            <div class="zenova-glass zenova-card-3d p-5 sm:p-6 space-y-4">
              <h3 class="text-lg font-extrabold">${pickText(lang, 'الذاكرة الشخصية وتفضيلاتك', 'Personal AI Memory')}</h3>
              <label class="flex items-center justify-between text-xs font-semibold p-3 rounded-xl zenova-glass-strong cursor-pointer">
                <span>${pickText(lang, 'الموافقة على حفظ التفضيلات', 'Memory Consent')}</span>
                <input type="checkbox" ${state.memoryConsent ? 'checked' : ''} data-action="toggle-memory-consent" class="accent-indigo-600 w-4 h-4" />
              </label>
              <label class="flex items-center justify-between text-xs font-semibold p-3 rounded-xl zenova-glass-strong cursor-pointer">
                <span>${pickText(lang, 'حفظ سجل المحادثات تلقائيًا', 'Auto-save Chat History')}</span>
                <input type="checkbox" ${state.saveHistory ? 'checked' : ''} data-action="toggle-save-history" class="accent-indigo-600 w-4 h-4" />
              </label>

              <form data-form="add-memory" class="flex gap-2">
                <input name="memory" type="text" maxlength="280" placeholder="${pickText(lang, 'أضف تفضيلاً يتذكره المساعد...', 'Add a preference to remember...')}" class="zenova-input zenova-input-sm flex-1" />
                <button type="submit" class="zenova-glow-btn px-4 py-2 text-xs font-bold shrink-0">+</button>
              </form>

              <div class="space-y-2 max-h-64 overflow-y-auto">
                ${
                  memories.length === 0
                    ? `<div class="text-xs zenova-muted text-center py-4">${pickText(lang, 'لا توجد عناصر ذاكرة محفوظة بعد.', 'No saved memory notes yet.')}</div>`
                    : memories
                        .map(
                          (m, idx) => `
                          <div class="zenova-glass-strong rounded-xl p-3 flex items-start justify-between gap-2 text-xs">
                            <span>${esc(m)}</span>
                            <button data-action="delete-memory" data-index="${idx}" class="text-rose-600 dark:text-rose-400 font-bold shrink-0">×</button>
                          </div>
                        `,
                        )
                        .join('')
                }
              </div>
            </div>
          </div>
          `
      }
    </div>
  `;
}

export interface FilesTasksViewState {
  taskFilter: 'all' | 'task' | 'schedule' | 'accounting';
  financialAnalysis: string;
  financialBusy: boolean;
}

export function renderFilesTasksView(
  state: AppState,
  uiState: FilesTasksViewState,
): string {
  const { lang, user, files, tasks } = state;
  const filteredTasks =
    uiState.taskFilter === 'all'
      ? tasks
      : tasks.filter((t) => t.category === uiState.taskFilter);

  return `
    <div class="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Files & PDF / Image Analysis -->
        <section class="zenova-glass zenova-card-3d p-6 space-y-4">
          <div>
            <h2 class="text-xl font-extrabold">${pickText(lang, 'إدارة الملفات وتحليل PDF والصور', 'Files, PDF & Image Analysis')}</h2>
            <p class="text-xs zenova-muted mt-0.5">${pickText(lang, 'ارفع ملف PDF أو صورة أو مستندًا لتلخيصه وتحليله بواسطة Gemini 4.', 'Upload a PDF, image, or document for instant Gemini 4 analysis and summary.')}</p>
          </div>

          <form data-form="analyze-file" class="space-y-3 zenova-glass-strong zenova-subcard-3d p-4">
            <input name="file" type="file" accept="application/pdf,image/*,text/*,audio/*" required class="zenova-file-input" />
            <input name="prompt" type="text" placeholder="${pickText(lang, 'ما الذي تريد تحليله أو تلخيصه؟ (اختياري)', 'What should ZENOVA extract or summarize? (optional)')}" class="zenova-input" />
            <button type="submit" class="w-full zenova-glow-btn text-xs font-bold py-2.5">
              ${pickText(lang, 'تحليل الملف بالذكاء الاصطناعي', 'Analyze File with Gemini')}
            </button>
          </form>

          <div class="space-y-3 max-h-[420px] overflow-y-auto">
            ${
              files.length === 0
                ? `<div class="text-xs zenova-muted text-center py-6">${pickText(lang, 'لم يتم تحليل أو حفظ ملفات بعد.', 'No analyzed files yet.')}</div>`
                : files
                    .map(
                      (f) => `
                      <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-2">
                        <div class="flex items-center justify-between gap-2">
                          <div class="text-sm font-bold truncate">📄 ${esc(f.name)}</div>
                          <div class="flex items-center gap-2 shrink-0">
                            <span class="text-[11px] zenova-muted font-mono-num">${formatBytes(f.sizeBytes)}</span>
                            ${
                              user
                                ? `<button data-action="delete-user-file" data-id="${esc(f.id)}" data-storage="${esc(f.storagePath || '')}" class="text-xs text-rose-600 dark:text-rose-400 hover:underline font-semibold">${pickText(lang, 'حذف', 'Delete')}</button>`
                                : ''
                            }
                          </div>
                        </div>
                        <div class="text-xs opacity-90 leading-relaxed whitespace-pre-line">${esc(f.summary || '')}</div>
                        ${
                          f.storageUrl
                            ? `<a href="${esc(f.storageUrl)}" target="_blank" rel="noopener noreferrer" class="inline-block text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline">${pickText(lang, 'فتح الملف المرفوع', 'Open Uploaded File')}</a>`
                            : ''
                        }
                      </div>
                    `,
                    )
                    .join('')
            }
          </div>
        </section>

        <!-- Tasks, Schedule & Accounting Tracker -->
        <section class="zenova-glass zenova-card-3d p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-xl font-extrabold">${pickText(lang, 'المهام، الجدول اليومي، والمحاسبة', 'Tasks, Schedule & Accounting')}</h2>
              <p class="text-xs zenova-muted mt-0.5">${pickText(lang, 'تُنشأ المهام بالصوت أو المحادثة أو يدويًا مع تحليل مالي ذكي.', 'Manage tasks, daily schedules, and accounting notes with AI analysis.')}</p>
            </div>
          </div>

          <!-- Category Filter Tabs -->
          <div class="flex flex-wrap gap-2">
            ${(
              [
                { id: 'all', ar: 'الكل', en: 'All' },
                { id: 'task', ar: 'المهام', en: 'Tasks' },
                { id: 'schedule', ar: 'الجدول اليومي', en: 'Schedule' },
                { id: 'accounting', ar: 'المحاسبة والمالية', en: 'Accounting' },
              ] as const
            )
              .map(
                (tab) => `
                <button data-action="set-task-filter" data-filter="${tab.id}" class="px-3.5 py-1.5 text-xs font-bold transition ${
                  uiState.taskFilter === tab.id
                    ? 'zenova-glow-btn'
                    : 'zenova-btn-3d opacity-85 hover:opacity-100'
                }">${pickText(lang, tab.ar, tab.en)}</button>
              `,
              )
              .join('')}
          </div>

          <form data-form="add-task" class="space-y-3 zenova-glass-strong zenova-subcard-3d p-4 relative z-20">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input name="title" type="text" required placeholder="${pickText(lang, 'عنوان المهمة أو البند المالي...', 'Task, schedule, or accounting entry...')}" class="zenova-input sm:col-span-2" />
              <div>
                ${renderUnifiedSelect({
                  id: 'task-category-select',
                  name: 'category',
                  value: 'task',
                  fullWidth: true,
                  ariaLabel: pickText(lang, 'التصنيف', 'Category'),
                  options: [
                    { value: 'task', label: pickText(lang, 'مهمة', 'Task') },
                    { value: 'schedule', label: pickText(lang, 'جدول يومي', 'Schedule') },
                    { value: 'accounting', label: pickText(lang, 'محاسبة ومالية', 'Accounting') },
                  ],
                })}
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input name="notes" type="text" placeholder="${pickText(lang, 'ملاحظات أو المبلغ (مثلاً: +1500 أو -450)...', 'Details or amount...')}" class="zenova-input zenova-input-sm sm:col-span-2" />
              <input name="dueDate" type="text" placeholder="${pickText(lang, 'الموعد / التاريخ', 'Date / Time')}" class="zenova-input zenova-input-sm" />
            </div>
            <button type="submit" class="w-full zenova-glow-btn py-2.5 text-xs font-bold">${pickText(lang, 'إضافة للقائمة', 'Add Entry')}</button>
          </form>

          <!-- AI Accounting & Schedule Helper -->
          <form data-form="ai-accounting-helper" class="zenova-glass-strong zenova-subcard-3d p-4 space-y-2.5 border-cyan-500/30">
            <div class="text-xs font-bold text-cyan-800 dark:text-cyan-400">${pickText(lang, 'مساعد الحسابات والجدولة الذكي (يوسف)', 'AI Accounting & Schedule Helper (Yousef)')}</div>
            <div class="flex gap-2">
              <input name="query" type="text" placeholder="${pickText(lang, 'مثلاً: احسب صافي المصروفات في القائمة أو نظّم جدولي اليوم...', 'e.g. Summarize my accounting notes or organize today schedule...')}" class="zenova-input zenova-input-sm flex-1" />
              <button type="submit" ${uiState.financialBusy ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold disabled:opacity-50 shrink-0 transition">
                ${uiState.financialBusy ? '...' : pickText(lang, 'تحليل', 'Analyze')}
              </button>
            </div>
            ${
              uiState.financialAnalysis
                ? `<div class="p-3 rounded-xl bg-slate-200/75 dark:bg-black/25 border border-slate-300/70 dark:border-white/10 text-xs leading-relaxed whitespace-pre-line">${formatRichText(uiState.financialAnalysis)}</div>`
                : ''
            }
          </form>

          <div class="space-y-2.5 max-h-[340px] overflow-y-auto">
            ${
              filteredTasks.length === 0
                ? `<div class="text-xs zenova-muted text-center py-6">${pickText(lang, 'لا توجد عناصر مطابقة حاليًا.', 'No matching entries recorded yet.')}</div>`
                : filteredTasks
                    .map(
                      (t) => `
                      <div class="zenova-glass-strong zenova-subcard-3d p-3.5 flex items-start justify-between gap-3">
                        <label class="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                          <input type="checkbox" ${t.completed ? 'checked' : ''} data-action="toggle-task" data-id="${esc(t.id)}" class="mt-1 accent-indigo-600 w-4 h-4" />
                          <div class="min-w-0">
                            <div class="text-sm font-bold ${t.completed ? 'line-through opacity-50' : ''}">${esc(t.title)}</div>
                            ${t.notes ? `<div class="text-xs zenova-muted mt-0.5">${esc(t.notes)}</div>` : ''}
                            <div class="flex items-center gap-2 mt-1.5">
                              <span class="text-[10px] px-2.5 py-0.5 rounded-full bg-purple-500/15 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300 font-semibold">${esc(t.category)}</span>
                              ${t.dueDate ? `<span class="text-[10px] zenova-muted font-mono-num">${esc(t.dueDate)}</span>` : ''}
                            </div>
                          </div>
                        </label>
                        <button data-action="delete-task" data-id="${esc(t.id)}" class="text-xs text-rose-600 dark:text-rose-400 hover:underline font-semibold shrink-0">${pickText(lang, 'حذف', 'Delete')}</button>
                      </div>
                    `,
                    )
                    .join('')
            }
          </div>
        </section>
      </div>
    </div>
  `;
}

export interface TranslateViewState {
  sourceText: string;
  targetLanguage: 'Arabic' | 'English';
  dialect: string;
  translatedText: string;
  busy: boolean;
}

export function renderTranslateView(
  state: AppState,
  tState: TranslateViewState,
): string {
  const { lang } = state;
  const dialects =
    tState.targetLanguage === 'Arabic'
      ? [
          { value: 'Modern Standard Arabic (العربية الفصحى)', ar: 'العربية الفصحى', en: 'Modern Standard Arabic' },
          { value: 'Yemeni Arabic dialect (اللهجة اليمنية)', ar: 'اللهجة اليمنية', en: 'Yemeni Dialect' },
          { value: 'Saudi Arabic dialect (اللهجة السعودية)', ar: 'اللهجة السعودية', en: 'Saudi Dialect' },
        ]
      : [
          { value: 'Natural Professional English', ar: 'إنجليزية احترافية', en: 'Professional English' },
          { value: 'Clear Everyday English', ar: 'إنجليزية يومية مبسطة', en: 'Everyday English' },
        ];

  return `
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div class="zenova-glass zenova-card-3d p-6 md:p-8 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-2xl font-extrabold">${pickText(lang, 'الترجمة الفورية الذكية', 'ZENOVA Instant Translator')}</h2>
            <p class="text-xs zenova-muted mt-0.5">
              ${pickText(
                lang,
                'ترجمة دقيقة بين العربية الفصحى واللهجة اليمنية والسعودية والإنجليزية مع إمكانية الإملاء والنطق الصوتي.',
                'Accurate translation across Modern Standard Arabic, Yemeni, Saudi, and English with voice dictation & speech.',
              )}
            </p>
          </div>
          <button data-action="translate-swap" class="zenova-btn-3d px-4 py-2 text-xs font-bold">
            ⇄ ${pickText(lang, 'تبديل اتجاه الترجمة', 'Swap Target Language')}
          </button>
        </div>

        <form data-form="translate-submit" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-col gap-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold zenova-muted">${pickText(lang, 'النص الأصلي', 'Source Text')}</span>
                <button type="button" data-action="dictate-to-translate" class="zenova-btn-3d px-3 py-1 text-xs font-semibold">
                  🎙️ ${pickText(lang, 'إملاء صوتي', 'Dictate')}
                </button>
              </div>
              <textarea
                id="zenova-translate-source"
                name="sourceText"
                rows="6"
                required
                placeholder="${pickText(lang, 'اكتب أو ألصق النص هنا (عربي أو إنجليزي)...', 'Type or paste text to translate...')}"
                class="zenova-textarea resize-none leading-relaxed"
              >${esc(tState.sourceText)}</textarea>
            </div>

            <div class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-col gap-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-indigo-700 dark:text-indigo-300">${pickText(lang, 'الترجمة الفورية', 'Translated Result')}</span>
                <div class="flex gap-1.5">
                  <button type="button" data-action="translate-speak" class="zenova-btn-3d px-3 py-1 text-xs font-semibold">
                    🔊 ${pickText(lang, 'نطق', 'Speak')}
                  </button>
                  <button type="button" data-action="translate-copy" class="zenova-btn-3d px-3 py-1 text-xs font-semibold">
                    📋 ${pickText(lang, 'نسخ', 'Copy')}
                  </button>
                </div>
              </div>
              <div class="zenova-input flex-1 min-h-[144px] leading-relaxed whitespace-pre-line ${
                tState.translatedText ? '' : 'opacity-60'
              }">
                ${
                  tState.busy
                    ? pickText(lang, 'جاري الترجمة...', 'Translating...')
                    : esc(tState.translatedText || pickText(lang, 'ستظهر الترجمة هنا فورًا...', 'Translation will appear here...'))
                }
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 relative z-20">
            ${renderUnifiedSelect({
              id: 'zenova-translate-target',
              name: 'targetLanguage',
              value: tState.targetLanguage,
              action: 'translate-target-change',
              ariaLabel: pickText(lang, 'اللغة المستهدفة', 'Target Language'),
              options: [
                { value: 'Arabic', label: pickText(lang, 'الترجمة إلى العربية', 'To Arabic') },
                { value: 'English', label: pickText(lang, 'الترجمة إلى الإنجليزية', 'To English') },
              ],
            })}

            ${renderUnifiedSelect({
              id: 'zenova-translate-dialect',
              name: 'dialect',
              value: tState.dialect,
              ariaLabel: pickText(lang, 'اللهجة / الأسلوب', 'Dialect or Style'),
              options: dialects.map((d) => ({
                value: d.value,
                label: pickText(lang, d.ar, d.en),
              })),
            })}

            <button type="submit" ${tState.busy ? 'disabled' : ''} class="ms-auto zenova-glow-btn text-xs font-bold px-7 py-2.5 disabled:opacity-50">
              ${tState.busy ? pickText(lang, 'جاري الترجمة...', 'Translating...') : pickText(lang, 'ترجمة الآن', 'Translate Now')}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderWhatsappView(
  state: AppState,
  draftForm: { recipientName: string; recipientPhone: string; messageText: string; approved: boolean },
): string {
  const { lang, whatsappCloudConfigured, whatsappDrafts } = state;
  const waDirectUrl = buildDeveloperWhatsAppUrl(
    draftForm.recipientPhone || state.developerProfile.whatsappNumber,
    draftForm.messageText || '',
  );

  return `
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div class="zenova-glass zenova-card-3d p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-2xl font-extrabold flex items-center gap-2">
              <span class="text-emerald-700 dark:text-emerald-400 font-display">WhatsApp Assistant</span>
            </h2>
            <p class="text-xs zenova-muted mt-0.5">
              ${pickText(
                lang,
                'جهّز الرسائل بالصوت أو الذكاء الاصطناعي، راجع النص، ولا يتم الإرسال إلا بعد موافقتك الصريحة.',
                'Prepare messages via voice or AI, review every word, and send only with your explicit approval.',
              )}
            </p>
          </div>
          <span class="px-3.5 py-1.5 rounded-full text-xs font-bold ${
            whatsappCloudConfigured
              ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/35'
              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/35'
          }">
            ${
              whatsappCloudConfigured
                ? pickText(lang, 'WhatsApp Cloud API: متصل', 'WhatsApp Cloud API: Connected')
                : pickText(lang, 'WhatsApp Cloud API غير مُعدّ — متاح عبر الرابط المباشر wa.me', 'Cloud API not configured — using direct wa.me link')
            }
          </span>
        </div>

        <!-- AI Message Composer Helper -->
        <form data-form="ai-draft-whatsapp" class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-wrap gap-2.5">
          <input name="prompt" type="text" required placeholder="${pickText(lang, 'اطلب من زينوفا صياغة رسالة واتساب (مثلاً: اعتذار مهذب عن تأخير الاجتماع)...', 'Ask ZENOVA to draft a WhatsApp message...')}" class="zenova-input flex-1 min-w-[220px]" />
          <button type="submit" class="zenova-glow-btn px-5 py-2.5 text-xs font-bold shrink-0">
            ${pickText(lang, 'صياغة بالذكاء الاصطناعي', 'AI Draft')}
          </button>
        </form>

        <!-- Review & Approve Form -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-3">
            <label class="block text-xs font-bold">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'اسم المستلم (اختياري)', 'Recipient Name (optional)')}</span>
              <input id="wa-recipient-name" type="text" value="${esc(draftForm.recipientName)}" class="zenova-input" />
            </label>
            <label class="block text-xs font-bold">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'رقم واتساب مع رمز الدولة (مثال: +966537251418)', 'WhatsApp Number with Country Code')}</span>
              <input id="wa-recipient-phone" type="tel" dir="ltr" value="${esc(draftForm.recipientPhone)}" placeholder="+966537251418" class="zenova-input font-mono-num" />
            </label>
            <label class="flex items-center gap-2.5 p-3.5 zenova-glass-strong zenova-subcard-3d cursor-pointer text-xs font-semibold">
              <input id="wa-approved-check" type="checkbox" ${draftForm.approved ? 'checked' : ''} class="w-4 h-4 accent-emerald-600" />
              <span>${pickText(lang, 'أؤكد مراجعة نص الرسالة وأوافق على تجهيزها/إرسالها.', 'I reviewed the message and explicitly approve preparing/sending it.')}</span>
            </label>
          </div>

          <div class="space-y-3 flex flex-col">
            <label class="block text-xs font-bold flex-1 flex flex-col">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'نص الرسالة للمراجعة قبل الإرسال', 'Message Text for Review')}</span>
              <textarea id="wa-message-text" rows="5" class="zenova-textarea flex-1 resize-none">${esc(draftForm.messageText)}</textarea>
            </label>
            <div class="flex flex-wrap gap-2">
              <button data-action="open-whatsapp-direct" data-url="${esc(waDirectUrl)}" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-3 px-4 rounded-xl shadow-lg shadow-emerald-600/20 transition">
                ${pickText(lang, 'فتح واتساب بالرسالة الجاهزة', 'Open WhatsApp with Draft')}
              </button>
              <button data-action="send-whatsapp-cloud" class="zenova-btn-3d flex-1 text-xs font-bold py-3 px-4">
                ${pickText(lang, 'إرسال عبر Cloud API', 'Send via Cloud API')}
              </button>
              <button data-action="save-whatsapp-draft" class="zenova-btn-3d px-4 py-3 text-xs font-bold">
                ${pickText(lang, 'حفظ مسودة', 'Save Draft')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Saved Drafts -->
      <div class="zenova-glass zenova-card-3d p-6 space-y-3">
        <h3 class="text-lg font-extrabold">${pickText(lang, 'المسودات المحفوظة', 'Saved WhatsApp Drafts')}</h3>
        ${
          whatsappDrafts.length === 0
            ? `<div class="text-xs zenova-muted py-4 text-center">${pickText(lang, 'لا توجد مسودات واتساب محفوظة.', 'No WhatsApp drafts saved yet.')}</div>`
            : whatsappDrafts
                .map(
                  (d) => `
                  <div class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-wrap items-center justify-between gap-3">
                    <div class="min-w-0 flex-1">
                      <div class="text-xs font-bold text-emerald-700 dark:text-emerald-400">${esc(d.recipientName || d.recipientPhone || pickText(lang, 'مستلم غير محدد', 'No recipient'))} · <span class="opacity-70">${esc(d.status)}</span></div>
                      <div class="text-sm opacity-90 truncate mt-0.5">${esc(d.messageText)}</div>
                    </div>
                    <div class="flex gap-2">
                      <button data-action="load-whatsapp-draft" data-id="${esc(d.id)}" class="zenova-glow-btn px-3 py-1.5 text-xs font-semibold">${pickText(lang, 'تحرير', 'Load')}</button>
                      <button data-action="delete-whatsapp-draft" data-id="${esc(d.id)}" class="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-500/25 transition">${pickText(lang, 'حذف', 'Delete')}</button>
                    </div>
                  </div>
                `,
                )
                .join('')
        }
      </div>
    </div>
  `;
}

export function renderAppearancePreviewBox(
  draft: AppearanceSettings,
  lang: LanguageCode,
): string {
  const isLight = draft.theme === 'light';
  const modelMeta = DESIGN_MODELS.find((m) => m.id === draft.designModel) || DESIGN_MODELS[0];

  const radius =
    draft.designModel === 'architect-minimal'
      ? '16px'
      : draft.designModel === 'aurora-depth'
        ? '26px'
        : '22px';

  const canvasBg = isLight
    ? draft.designModel === 'aurora-depth'
      ? `radial-gradient(circle at 20% 10%, ${esc(draft.accentColor)}28, transparent 48%), linear-gradient(155deg, #dce8fb 0%, #ede8fb 55%, #dff3fb 100%)`
      : 'linear-gradient(160deg, #dde6f4 0%, #eaeff9 55%, #e2e6f7 100%)'
    : draft.designModel === 'aurora-depth'
      ? `radial-gradient(circle at 20% 10%, ${esc(draft.accentColor)}30, transparent 48%), linear-gradient(160deg, #050814 0%, #0d132b 60%, #1a113a 100%)`
      : 'linear-gradient(160deg, #050711 0%, #0d1326 60%, #171033 100%)';

  const cardBg = isLight
    ? draft.designModel === 'neo-luxe'
      ? 'linear-gradient(155deg, #ffffff 0%, #eaf0fa 100%)'
      : 'rgba(255, 255, 255, 0.94)'
    : draft.designModel === 'neo-luxe'
      ? 'linear-gradient(155deg, rgba(26, 37, 74, 0.95) 0%, rgba(12, 17, 37, 0.96) 100%)'
      : 'rgba(14, 21, 44, 0.88)';

  const cardShadow = isLight
    ? draft.designModel === 'neo-luxe'
      ? '0 20px 38px -14px rgba(15,23,42,0.22), inset 0 2px 0 #ffffff, inset 0 -3px 0 rgba(148,163,184,0.3)'
      : '0 14px 28px -12px rgba(15,23,42,0.16), inset 0 1px 0 #ffffff'
    : draft.designModel === 'neo-luxe'
      ? '0 22px 42px -12px rgba(2,6,23,0.85), inset 0 2px 0 rgba(255,255,255,0.16), inset 0 -3px 0 rgba(2,6,23,0.6)'
      : '0 16px 34px -12px rgba(2,6,23,0.72), inset 0 1px 0 rgba(255,255,255,0.14)';

  const textColor = isLight ? '#0f172a' : '#f1f5f9';
  const mutedColor = isLight ? '#475569' : '#94a3b8';
  const borderCol =
    draft.designModel === 'aurora-depth'
      ? `${esc(draft.accentColor)}66`
      : isLight
        ? 'rgba(37, 99, 235, 0.22)'
        : 'rgba(129, 140, 248, 0.28)';
  const gradTitle = isLight
    ? `linear-gradient(135deg, ${esc(draft.primaryColor)}, ${esc(draft.secondaryColor)})`
    : `linear-gradient(135deg, ${esc(draft.accentColor)}, ${esc(draft.primaryColor)}, ${esc(draft.secondaryColor)})`;
  const btnStyle = `background: linear-gradient(145deg, ${esc(draft.primaryColor)}, ${esc(draft.secondaryColor)}); color: #ffffff; box-shadow: 0 10px 22px -6px ${esc(draft.primaryColor)}77, inset 0 1px 0 rgba(255,255,255,0.32);`;
  const inputBg = isLight ? 'rgba(255,255,255,0.92)' : 'rgba(5,9,22,0.68)';

  return `
    <div class="p-4 sm:p-5 space-y-4 border transition-all" style="background: ${canvasBg}; color: ${textColor}; border-color: ${borderCol}; border-radius: ${radius};">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-xs font-extrabold uppercase tracking-wider" style="color: ${mutedColor};">
          ${pickText(lang, 'معاينة حية قبل الحفظ', 'Live Preview Before Saving')}
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold" style="background: ${esc(draft.secondaryColor)}22; color: ${isLight ? esc(draft.secondaryColor) : esc(draft.accentColor)}; border: 1px solid ${esc(draft.secondaryColor)}44;">
            ${esc(pickText(lang, modelMeta.nameAr, modelMeta.nameEn))}
          </span>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold" style="background: ${esc(draft.primaryColor)}22; color: ${isLight ? esc(draft.primaryColor) : esc(draft.accentColor)}; border: 1px solid ${esc(draft.primaryColor)}55;">
            ${isLight ? pickText(lang, 'الوضع الفاتح', 'Light Mode') : pickText(lang, 'الوضع الداكن', 'Dark Mode')}
          </span>
        </div>
      </div>

      <div class="p-4 space-y-3 border" style="background: ${cardBg}; border-color: ${borderCol}; border-radius: ${radius}; box-shadow: ${cardShadow};">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="text-base font-extrabold font-display" style="background: ${gradTitle}; -webkit-background-clip: text; background-clip: text; color: transparent;">
              ZENOVA | زينوفا
            </div>
            <div class="text-xs" style="color: ${mutedColor};">
              ${pickText(lang, 'تباين النصوص والأزرار وحقول الإدخال في النموذج المختار.', 'Typography, input fields, and 3D buttons under the selected design model.')}
            </div>
          </div>
          <span class="px-4 py-2 rounded-xl text-xs font-bold" style="${btnStyle}">
            ${pickText(lang, 'زر الإجراء الرئيسي', 'Primary Action')}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <div class="px-3 py-2 rounded-xl text-xs border" style="background: ${inputBg}; border-color: ${borderCol}; color: ${mutedColor};">
            ${pickText(lang, 'حقل إدخال أنيق موحّد الحواف...', 'Unified sleek input well...')}
          </div>
          <div class="px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-between" style="background: ${cardBg}; border-color: ${borderCol};">
            <span>${pickText(lang, 'قائمة منسدلة موحّدة', 'Unified Dropdown')}</span>
            <span style="color: ${mutedColor};">▾</span>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-xs" style="border-color: ${borderCol};">
          <div class="px-3 py-1.5 rounded-xl font-semibold" style="background: ${esc(draft.secondaryColor)}22; color: ${isLight ? esc(draft.secondaryColor) : esc(draft.accentColor)};">
            ${pickText(lang, 'بطاقة رد المساعد واضحة ومقروءة بالكامل', 'Assistant bubble remains crisp and legible')}
          </div>
          <span class="text-[11px] font-semibold font-mono-num" style="color: ${mutedColor};">
            ${pickText(lang, 'سرعة الشريط:', 'Ticker Speed:')} ${esc(draft.tickerSpeed)}
          </span>
        </div>
      </div>

      ${renderBottomTicker(draft, lang, true)}
    </div>
  `;
}

export function renderSettingsView(state: AppState): string {
  const { lang, appearanceDraft, appearancePreviewActive } = state;

  return `
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <!-- Language & Spatial Settings -->
      <div class="zenova-glass zenova-card-3d p-6 space-y-5 relative z-20">
        <div>
          <h2 class="text-2xl font-extrabold">${pickText(lang, 'الإعدادات وتخصيص التصميم والمظهر', 'Settings, Design Models & Theme Studio')}</h2>
          <p class="text-xs zenova-muted mt-1">
            ${pickText(
              lang,
              'اختر نموذج التصميم المعماري، عدّل ألوان المنصة، بدّل بين الوضعين الفاتح والداكن، وخصص الشريط المتحرك مع معاينة فورية.',
              'Switch between modern 3D UI design models, customize platform palette & Light/Dark mode, and edit the bottom ticker with live preview.',
            )}
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-2.5">
            <div class="text-xs font-bold zenova-muted">${pickText(lang, 'لغة الواجهة والاتجاه', 'UI Language & Direction')}</div>
            <div class="flex gap-2">
              <button data-action="set-lang" data-lang="ar" class="flex-1 py-2 text-xs font-bold ${lang === 'ar' ? 'zenova-glow-btn' : 'zenova-btn-3d'}">العربية (RTL)</button>
              <button data-action="set-lang" data-lang="en" class="flex-1 py-2 text-xs font-bold ${lang === 'en' ? 'zenova-glow-btn' : 'zenova-btn-3d'}">English (LTR)</button>
            </div>
          </div>

          <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-2.5">
            <div class="text-xs font-bold zenova-muted">${pickText(lang, 'تفضيل لغة الذكاء الاصطناعي', 'AI Language Mode')}</div>
            ${renderUnifiedSelect({
              id: 'settings-lang-pref',
              value: state.langPref,
              action: 'set-lang-pref',
              fullWidth: true,
              ariaLabel: pickText(lang, 'تفضيل لغة الذكاء الاصطناعي', 'AI Language Mode'),
              options: [
                {
                  value: 'auto',
                  label: pickText(lang, 'تبديل تلقائي (عربي / لهجات / إنجليزي)', 'Auto-Switch (Arabic / Dialects / English)'),
                },
                { value: 'ar', label: pickText(lang, 'العربية أولاً', 'Arabic Primary') },
                { value: 'en', label: 'English Primary' },
              ],
            })}
          </div>

          <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-2.5">
            <div class="text-xs font-bold zenova-muted">${pickText(lang, 'وضع الواقع الممتد Spatial XR', 'Spatial XR Mode')}</div>
            <button data-action="toggle-xr-mode" class="w-full zenova-glow-btn py-2.5 text-xs font-bold">
              ${pickText(lang, 'تفعيل العرض ثلاثي الأبعاد / XR', 'Enter Spatial 3D / XR Mode')}
            </button>
          </div>
        </div>
      </div>

      <!-- Design Models + Appearance & Color Palette Studio -->
      <div class="zenova-glass zenova-card-3d p-6 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300/70 dark:border-white/10 pb-4">
          <div>
            <h3 class="text-xl font-extrabold">${pickText(lang, 'نماذج التصميم الحديثة والألوان والشريط', 'UI Design Models, Palette & Ticker')}</h3>
            <p class="text-xs zenova-muted mt-0.5">${pickText(lang, 'بدّل بين 4 نماذج تصميم شبه ثلاثية الأبعاد، واختر ألوانك المفضلة مع معاينة حية قبل الحفظ.', 'Pick from 4 semi-3D UI models and customize colors & ticker with live preview.')}</p>
          </div>
          <button
            data-action="toggle-appearance-preview"
            class="px-4 py-2 text-xs font-bold transition ${
              appearancePreviewActive
                ? 'rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-800 dark:text-amber-300'
                : 'zenova-btn-3d'
            }"
          >
            ${
              appearancePreviewActive
                ? pickText(lang, 'إيقاف معاينة كامل المنصة', 'Exit Full-App Preview')
                : pickText(lang, 'معاينة على كامل المنصة', 'Preview Full App Live')
            }
          </button>
        </div>

        <!-- 4 Selectable Modern Design Models -->
        <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs font-extrabold uppercase tracking-wider zenova-muted">${pickText(lang, 'نماذج تصميم الواجهة الحديثة', 'Modern UI Design Models')}</div>
            <span class="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">${pickText(lang, 'تعمل بسلاسة في الوضعين الفاتح والداكن', 'Optimized for Light & Dark modes')}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            ${DESIGN_MODELS.map((model) => {
              const selected = appearanceDraft.designModel === model.id;
              return `
                <button
                  type="button"
                  data-action="select-design-model"
                  data-model-id="${esc(model.id)}"
                  class="zenova-subcard-3d p-3.5 text-start border transition flex flex-col justify-between gap-2 ${
                    selected
                      ? 'zenova-glass ring-2 ring-indigo-500/75 border-indigo-500 shadow-lg'
                      : 'zenova-glass border-slate-300/60 dark:border-white/10 zenova-hover-lift'
                  }"
                >
                  <div>
                    <div class="flex items-center justify-between gap-2 mb-1.5">
                      <span class="text-xs font-extrabold">${esc(pickText(lang, model.nameAr, model.nameEn))}</span>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${selected ? 'bg-indigo-600 text-white' : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'}">${esc(pickText(lang, model.badgeAr, model.badgeEn))}</span>
                    </div>
                    <p class="text-[11px] zenova-muted leading-relaxed">${esc(pickText(lang, model.descAr, model.descEn))}</p>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Theme Mode Switch (Draft) + Presets -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3">
            <div class="text-xs font-bold zenova-muted">${pickText(lang, 'الوضع الأساسي (داكن / فاتح)', 'Base Theme Mode')}</div>
            <div class="flex gap-2">
              <button data-action="set-draft-theme" data-theme="dark" class="flex-1 py-2.5 text-xs font-bold transition ${appearanceDraft.theme === 'dark' ? 'zenova-glow-btn' : 'zenova-btn-3d'}">
                🌙 ${pickText(lang, 'الوضع الداكن', 'Dark Mode')}
              </button>
              <button data-action="set-draft-theme" data-theme="light" class="flex-1 py-2.5 text-xs font-bold transition ${appearanceDraft.theme === 'light' ? 'zenova-glow-btn' : 'zenova-btn-3d'}">
                ☀️ ${pickText(lang, 'الوضع الفاتح', 'Light Mode')}
              </button>
            </div>
            <p class="text-[11px] zenova-muted leading-relaxed">
              ${pickText(
                lang,
                'تم ضبط الوضع الفاتح والداكن بتباين واضح يضمن قراءة جميع النصوص والحقول والقوائم بأريحية.',
                'Light and Dark modes are tuned for crisp WCAG contrast across every input, dropdown, and 3D card.',
              )}
            </p>
          </div>

          <div class="lg:col-span-2 zenova-glass-strong zenova-subcard-3d p-4 space-y-3">
            <div class="text-xs font-bold zenova-muted">${pickText(lang, 'حزم ألوان جاهزة لهوية زينوفا', 'ZENOVA Curated Color Presets')}</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
              ${APPEARANCE_PRESETS.map((preset) => {
                const selected = appearanceDraft.presetId === preset.id;
                return `
                  <button
                    type="button"
                    data-action="select-appearance-preset"
                    data-preset-id="${esc(preset.id)}"
                    class="p-3 rounded-2xl text-start border transition ${
                      selected
                        ? 'zenova-glass border-indigo-500 ring-2 ring-indigo-500/35'
                        : 'zenova-glass border-slate-300/60 dark:border-white/10 hover:border-indigo-400/50'
                    }"
                  >
                    <div class="flex items-center gap-1.5 mb-2">
                      <span class="w-4 h-4 rounded-full border border-white/40 shadow-sm" style="background:${esc(preset.primaryColor)}"></span>
                      <span class="w-4 h-4 rounded-full border border-white/40 shadow-sm" style="background:${esc(preset.secondaryColor)}"></span>
                      <span class="w-4 h-4 rounded-full border border-white/40 shadow-sm" style="background:${esc(preset.accentColor)}"></span>
                      <span class="w-4 h-4 rounded-full border border-white/40 shadow-sm" style="background:${esc(preset.tickerBgStart)}"></span>
                    </div>
                    <div class="text-xs font-bold">${esc(pickText(lang, preset.nameAr, preset.nameEn))}</div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Custom Color Pickers -->
        <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3">
          <div class="text-xs font-bold zenova-muted">${pickText(lang, 'تخصيص دقيق للألوان', 'Fine-Tune Palette Colors')}</div>
          <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
            ${(
              [
                { field: 'primaryColor', ar: 'اللون الرئيسي', en: 'Primary Blue' },
                { field: 'secondaryColor', ar: 'اللون الثانوي', en: 'Secondary Violet' },
                { field: 'accentColor', ar: 'لون الإبراز', en: 'Accent Glow' },
                { field: 'tickerBgStart', ar: 'بداية خلفية الشريط', en: 'Ticker Start' },
                { field: 'tickerBgEnd', ar: 'نهاية خلفية الشريط', en: 'Ticker End' },
              ] as const
            )
              .map(
                (item) => `
                <label class="zenova-glass rounded-2xl p-2.5 flex items-center justify-between gap-2 cursor-pointer">
                  <span class="text-[11px] font-semibold leading-tight">${pickText(lang, item.ar, item.en)}</span>
                  <input
                    type="color"
                    data-appearance-field="${item.field}"
                    value="${esc(appearanceDraft[item.field])}"
                    class="w-8 h-8 rounded-lg border-0 bg-transparent cursor-pointer shrink-0"
                  />
                </label>
              `,
              )
              .join('')}
          </div>
        </div>

        <!-- Animated Bottom Ticker Customization -->
        <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-4 relative z-20">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-sm font-bold">${pickText(lang, 'تخصيص الشريط المتحرك أسفل المنصة', 'Animated Bottom Ticker Settings')}</div>
              <div class="text-xs zenova-muted">${pickText(lang, 'تحديث بيانات المطور والعبارات التعريفية وحالة الشريط وسرعة حركته.', 'Edit developer info, bilingual taglines, visibility, and scroll speed.')}</div>
            </div>
            <div class="flex flex-wrap items-center gap-3">
              <label class="flex items-center gap-2 px-3 py-1.5 rounded-xl zenova-glass text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  data-appearance-field="tickerEnabled"
                  ${appearanceDraft.tickerEnabled ? 'checked' : ''}
                  class="accent-indigo-600 w-4 h-4"
                />
                <span>${pickText(lang, 'إظهار الشريط السفلي', 'Show Bottom Ticker')}</span>
              </label>

              ${renderUnifiedSelect({
                id: 'settings-ticker-speed',
                value: appearanceDraft.tickerSpeed,
                appearanceField: 'tickerSpeed',
                compact: true,
                alignMenu: 'end',
                ariaLabel: pickText(lang, 'سرعة الشريط', 'Ticker Speed'),
                options: [
                  { value: 'slow', label: pickText(lang, 'حركة بطيئة', 'Slow Scroll') },
                  { value: 'normal', label: pickText(lang, 'حركة متوسطة', 'Normal Scroll') },
                  { value: 'fast', label: pickText(lang, 'حركة سريعة', 'Fast Scroll') },
                ],
              })}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label class="block text-xs font-bold">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'اسم المطور في الشريط (عربي / إنجليزي)', 'Developer Name (Bilingual)')}</span>
              <input type="text" data-appearance-field="tickerDevName" value="${esc(appearanceDraft.tickerDevName)}" class="zenova-input zenova-input-sm" />
            </label>
            <label class="block text-xs font-bold">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'البريد الإلكتروني في الشريط', 'Ticker Email')}</span>
              <input type="text" dir="ltr" data-appearance-field="tickerEmail" value="${esc(appearanceDraft.tickerEmail)}" class="zenova-input zenova-input-sm font-mono-num" />
            </label>
            <label class="block text-xs font-bold">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'رقم الواتساب في الشريط', 'Ticker WhatsApp')}</span>
              <input type="text" dir="ltr" data-appearance-field="tickerWhatsapp" value="${esc(appearanceDraft.tickerWhatsapp)}" class="zenova-input zenova-input-sm font-mono-num" />
            </label>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label class="block text-xs font-bold">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'العبارة التعريفية بالعربية', 'Arabic Ticker Tagline')}</span>
              <input type="text" dir="rtl" data-appearance-field="tickerTaglineAr" value="${esc(appearanceDraft.tickerTaglineAr)}" class="zenova-input zenova-input-sm" />
            </label>
            <label class="block text-xs font-bold">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'العبارة التعريفية بالإنجليزية', 'English Ticker Tagline')}</span>
              <input type="text" dir="ltr" data-appearance-field="tickerTaglineEn" value="${esc(appearanceDraft.tickerTaglineEn)}" class="zenova-input zenova-input-sm" />
            </label>
          </div>
        </div>

        <!-- Live Preview Container -->
        <div id="zenova-appearance-preview">
          ${renderAppearancePreviewBox(appearanceDraft, lang)}
        </div>

        <!-- Save / Discard / Restore Defaults Actions -->
        <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div class="flex flex-wrap gap-2.5">
            <button data-action="save-appearance" class="zenova-glow-btn text-xs sm:text-sm font-bold px-6 py-2.5">
              ${pickText(lang, 'حفظ وتطبيق التعديلات', 'Save & Apply Changes')}
            </button>
            <button data-action="discard-appearance-draft" class="zenova-btn-3d px-4 py-2.5 text-xs font-bold">
              ${pickText(lang, 'التراجع عن المسودة', 'Discard Draft')}
            </button>
          </div>

          <button data-action="reset-appearance" class="px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-500/25 transition">
            ${pickText(lang, 'استعادة الإعدادات الافتراضية', 'Restore Default Settings')}
          </button>
        </div>
      </div>

      <!-- Privacy & Backup -->
      <div class="zenova-glass zenova-card-3d p-6 space-y-3">
        <div class="text-sm font-extrabold">${pickText(lang, 'الأمان والنسخ الاحتياطي للبيانات', 'Privacy & Data Backup')}</div>
        <p class="text-xs zenova-muted">
          ${pickText(
            lang,
            'مفاتيح الذكاء الاصطناعي محمية بالكامل على الخادم، وتُحفظ إعدادات التصميم والألوان والشريط تلقائيًا في متصفحك عند الحفظ.',
            'AI API keys are secured server-side, and saved design model, palette, and ticker settings persist automatically across restarts.',
          )}
        </p>
        <div class="flex flex-wrap gap-2.5">
          <button data-action="export-workspace-backup" class="zenova-glow-btn px-4 py-2 text-xs font-bold">
            ${pickText(lang, 'تصدير نسخة احتياطية (JSON)', 'Export Workspace Backup (JSON)')}
          </button>
          ${
            state.user
              ? `<button data-action="google-signout" class="px-4 py-2 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-500/25 transition">${pickText(lang, 'تسجيل الخروج', 'Sign Out')}</button>`
              : `<button data-action="google-signin" class="zenova-btn-3d px-4 py-2 text-xs font-bold">${pickText(lang, 'تسجيل الدخول بحساب Google', 'Sign In with Google')}</button>`
          }
        </div>
      </div>
    </div>
  `;
}
