import { onAuthStateChanged } from 'firebase/auth';
import {
  APPEARANCE_PRESETS,
  buildDeveloperWhatsAppUrl,
  DEFAULT_DEVELOPER_PROFILE,
  getAssistantById,
  pickText,
  ZENOVA_LOGO_URL,
} from '../constants';
import { auth, checkIsAdmin, logOut, signInWithGoogle } from '../firebase';
import {
  appendConversationMessage,
  createConversation,
  createUserTask,
  createWhatsappDraft,
  deleteCertificate,
  deleteConversation,
  deleteExperience,
  deleteProject,
  deleteQualification,
  deleteSkill,
  deleteStorageFile,
  deleteUserFileRecord,
  deleteUserTask,
  deleteWhatsappDraft,
  listConversationMessages,
  listConversations,
  listUserFiles,
  listUserTasks,
  listWhatsappDrafts,
  loadPortfolioBundle,
  loadUserPreferences,
  renameConversation,
  saveCertificate,
  saveDeveloperProfile,
  saveExperience,
  saveProject,
  saveQualification,
  saveSkill,
  saveUserFileRecord,
  saveUserPreferences,
  toggleUserTask,
  updateWhatsappDraftStatus,
  uploadFileToStorage,
} from '../services/firestoreService';
import {
  analyzeFileWithGemini,
  fetchServerHealth,
  sendChatToGemini,
  sendWhatsAppCloudMessage,
  translateWithGemini,
} from '../services/geminiClient';
import { LiveVoiceService } from '../services/liveVoiceService';
import { store, type AppState } from '../state/appStore';
import type {
  AppearanceSettings,
  AssistantId,
  ChatAttachment,
  ChatMessageRecord,
  DesignModelId,
  LanguagePreference,
  NavView,
  PendingToolAction,
  SkillCategory,
  ThemeMode,
  TickerSpeed,
} from '../types';
import type { ZenovaXRScene } from '../xr/ZenovaXRScene';
import { renderBottomTicker } from './components/bottomTicker';
import { renderSiteFooter } from './components/siteFooter';
import { esc, fileToBase64, validateEmailAddress } from './helpers';
import {
  renderAssistantsView,
  renderChatView,
  renderFilesTasksView,
  renderHistoryView,
  renderHomeView,
  renderLoginView,
  renderSettingsView,
  renderAppearancePreviewBox,
  renderTranslateView,
  renderVoiceStudioView,
  renderWhatsappView,
  renderAboutView,
  renderContactView,
  renderDeveloperView,
  renderAdminView,
  type AdminEditingTarget,
  type AdminTab,
  type FilesTasksViewState,
  type TranslateViewState,
} from './views';

export class AppController {
  private rootEl: HTMLElement;
  private xrScene: ZenovaXRScene;
  private liveVoice: LiveVoiceService;
  private draftAttachments: ChatAttachment[] = [];
  private historySearch = '';
  private adminTab: AdminTab = 'profile';
  private adminEditing: AdminEditingTarget = null;
  private filesTasksUi: FilesTasksViewState = {
    taskFilter: 'all',
    financialAnalysis: '',
    financialBusy: false,
  };
  private translateUi: TranslateViewState = {
    sourceText: '',
    targetLanguage: 'English',
    dialect: 'Natural Professional English',
    translatedText: '',
    busy: false,
  };
  private waDraftForm = {
    recipientName: '',
    recipientPhone: '',
    messageText: '',
    approved: false,
  };
  private lastFocusedId: string | null = null;
  private renderScheduled = false;

  constructor(rootEl: HTMLElement, xrScene: ZenovaXRScene) {
    this.rootEl = rootEl;
    this.xrScene = xrScene;

    this.liveVoice = new LiveVoiceService({
      onStateChange: (voiceState) => {
        store.setState({ voiceState });
        this.xrScene.setVoiceState(voiceState, store.getState().audioLevel);
      },
      onInputTranscript: (chunk) => {
        const prev = store.getState().liveInputBuffer;
        const next = `${prev} ${chunk}`.trim();
        store.setState({ liveInputBuffer: next });
        this.xrScene.setTranscript(`You: ${next}`);
      },
      onOutputTranscript: (chunk) => {
        const prev = store.getState().liveOutputBuffer;
        const next = `${prev} ${chunk}`.trim();
        store.setState({ liveOutputBuffer: next });
        this.xrScene.setTranscript(`ZENOVA: ${next}`);
      },
      onTurnComplete: () => {
        const st = store.getState();
        const history = [...st.liveHistory];
        if (st.liveInputBuffer.trim()) {
          history.push({ speaker: 'user', text: st.liveInputBuffer.trim() });
        }
        if (st.liveOutputBuffer.trim()) {
          history.push({ speaker: 'assistant', text: st.liveOutputBuffer.trim() });
        }
        store.setState({
          liveHistory: history.slice(-30),
          liveInputBuffer: '',
          liveOutputBuffer: '',
        });
      },
      onAudioLevel: (audioLevel) => {
        this.xrScene.setAudioLevel(audioLevel);
        // Only update audio level without rebuilding DOM every 60ms unless on voice/home
        const orb = this.rootEl.querySelector<HTMLElement>('[data-action="toggle-live-voice"]');
        if (orb && store.getState().voiceState !== 'idle') {
          orb.style.transform = `scale(${(1 + audioLevel * 0.22).toFixed(3)})`;
        }
      },
      onToolAction: (action) => {
        store.setState((prev) => ({
          pendingActions: [...prev.pendingActions, action].slice(-5),
        }));
      },
      onError: (msg) => {
        store.showToast(msg, 'error');
      },
    });

    store.subscribe(() => this.scheduleRender());
    this.bindEvents();
    this.initBootstrap();
  }

  private async initBootstrap(): Promise<void> {
    this.xrScene.setAssistant(store.getState().activeAssistantId);
    this.xrScene.setSpatialCardVisible(store.getState().xrInteractiveMode);

    fetchServerHealth()
      .then((h) => {
        store.setState({
          hasGeminiKey: h.hasGeminiKey,
          whatsappCloudConfigured: h.whatsappCloudConfigured,
        });
      })
      .catch(() => {
        // ignore startup health check failure
      });

    // Load public developer portfolio immediately
    this.refreshPortfolio(false);

    onAuthStateChanged(auth, async (user) => {
      const isAdmin = await checkIsAdmin(user);
      store.setState({ authReady: true, user, isAdmin });
      if (user) {
        await this.loadSignedInUserData(user.uid, isAdmin);
      } else {
        store.setState({
          conversations: [],
          activeConversationId: null,
          tasks: [],
          files: [],
          whatsappDrafts: [],
          memories: [],
        });
      }
    });
  }

  private async refreshPortfolio(includeHidden: boolean): Promise<void> {
    try {
      const bundle = await loadPortfolioBundle(includeHidden);
      store.setState({
        developerProfile: bundle.profile,
        qualifications: bundle.qualifications,
        certificates: bundle.certificates,
        experiences: bundle.experiences,
        skills: bundle.skills,
        projects: bundle.projects,
        portfolioLoaded: true,
      });
    } catch (err) {
      console.warn('Portfolio load fallback:', err);
      store.setState({ portfolioLoaded: true });
    }
  }

  private async loadSignedInUserData(uid: string, isAdmin: boolean): Promise<void> {
    try {
      const [prefs, conversations, tasks, files, whatsappDrafts] = await Promise.all([
        loadUserPreferences(uid),
        listConversations(uid),
        listUserTasks(uid),
        listUserFiles(uid),
        listWhatsappDrafts(uid),
      ]);
      if (prefs) {
        const hasLocalAppearance = Boolean(localStorage.getItem('zenova_appearance_v1'));
        store.setState({
          langPref: prefs.language,
          lang: prefs.language === 'en' ? 'en' : prefs.language === 'ar' ? 'ar' : store.getState().lang,
          ...(hasLocalAppearance ? {} : { theme: prefs.theme }),
          activeAssistantId: prefs.preferredAssistantId,
          voiceSpeed: prefs.voiceSpeed,
          voicePitch: prefs.voicePitch,
          memoryConsent: prefs.memoryConsent,
          saveHistory: prefs.saveHistory,
          memories: prefs.memories,
        });
        this.xrScene.setAssistant(prefs.preferredAssistantId);
      }
      store.setState({ conversations, tasks, files, whatsappDrafts });
      if (isAdmin) {
        await this.refreshPortfolio(true);
      }
    } catch (err) {
      console.error('User workspace load error:', err);
    }
  }

  async toggleLiveVoice(): Promise<void> {
    const st = store.getState();
    if (st.voiceState !== 'idle') {
      await this.liveVoice.stop();
      return;
    }
    try {
      await this.liveVoice.start(st.activeAssistantId, st.langPref, st.voiceSpeed);
    } catch (err) {
      store.showToast(
        err instanceof Error ? err.message : 'Unable to start live voice.',
        'error',
      );
    }
  }

  selectAssistant(id: AssistantId): void {
    const a = getAssistantById(id);
    store.setState({
      activeAssistantId: id,
      voiceSpeed: a.defaultSpeed,
      voicePitch: a.defaultPitch,
    });
    this.xrScene.setAssistant(id);
    this.persistUserPrefsIfSignedIn();
    store.showToast(
      pickText(
        store.getState().lang,
        `تم اختيار المساعد: ${a.nameAr}`,
        `Selected assistant: ${a.nameEn}`,
      ),
      'info',
    );
  }

  private persistUserPrefsIfSignedIn(): void {
    const st = store.getState();
    if (!st.user) return;
    void saveUserPreferences(st.user.uid, {
      language: st.langPref,
      theme: st.theme,
      preferredAssistantId: st.activeAssistantId,
      voiceSpeed: st.voiceSpeed,
      voicePitch: st.voicePitch,
      memoryConsent: st.memoryConsent,
      saveHistory: st.saveHistory,
      memories: st.memories,
    }).catch((err) => console.warn('Save prefs warning:', err));
  }

  private scheduleRender(): void {
    if (this.renderScheduled) return;
    this.renderScheduled = true;
    requestAnimationFrame(() => {
      this.renderScheduled = false;
      this.render();
    });
  }

  render(): void {
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl?.id) {
      this.lastFocusedId = activeEl.id;
    }

    const st = store.getState();
    const { lang, activeView, user, isAdmin, developerProfile: p } = st;

    const navItems: Array<{ id: NavView; ar: string; en: string }> = [
      { id: 'home', ar: 'الرئيسية', en: 'Home' },
      { id: 'voice', ar: 'الصوت المباشر', en: 'Live Voice' },
      { id: 'chat', ar: 'المحادثة', en: 'Chat' },
      { id: 'translate', ar: 'الترجمة', en: 'Translate' },
      { id: 'assistants', ar: 'المساعدون', en: 'Assistants' },
      { id: 'whatsapp', ar: 'واتساب', en: 'WhatsApp' },
      { id: 'files', ar: 'المهام والملفات', en: 'Files & Tasks' },
      { id: 'history', ar: 'السجل والذاكرة', en: 'History' },
      { id: 'developer', ar: 'مطور المنصة', en: 'Developer' },
      { id: 'about', ar: 'من نحن', en: 'About' },
      { id: 'contact', ar: 'التواصل', en: 'Contact' },
      { id: 'settings', ar: 'الإعدادات', en: 'Settings' },
      { id: 'admin', ar: 'إدارة المطور', en: 'Admin' },
    ];

    let pageHtml = '';
    if (activeView === 'home') pageHtml = renderHomeView(st);
    else if (activeView === 'voice') pageHtml = renderVoiceStudioView(st);
    else if (activeView === 'chat') pageHtml = renderChatView(st, this.draftAttachments);
    else if (activeView === 'translate') pageHtml = renderTranslateView(st, this.translateUi);
    else if (activeView === 'assistants') pageHtml = renderAssistantsView(st);
    else if (activeView === 'history') pageHtml = renderHistoryView(st, this.historySearch);
    else if (activeView === 'files') pageHtml = renderFilesTasksView(st, this.filesTasksUi);
    else if (activeView === 'whatsapp') pageHtml = renderWhatsappView(st, this.waDraftForm);
    else if (activeView === 'settings') pageHtml = renderSettingsView(st);
    else if (activeView === 'about') pageHtml = renderAboutView(st);
    else if (activeView === 'developer') pageHtml = renderDeveloperView(st, st.adminPreviewMode);
    else if (activeView === 'contact') pageHtml = renderContactView(st);
    else if (activeView === 'login') pageHtml = renderLoginView(st);
    else if (activeView === 'admin') pageHtml = renderAdminView(st, this.adminTab, this.adminEditing);

    const effectiveAppearance = store.getEffectiveAppearance();
    const effectiveTheme = effectiveAppearance.theme;
    const tickerBottomPad = effectiveAppearance.tickerEnabled ? 'pb-14' : '';
    const toastBottomOffset = effectiveAppearance.tickerEnabled ? 'bottom-14' : 'bottom-5';

    this.rootEl.innerHTML = `
      <div class="min-h-screen flex flex-col ${tickerBottomPad}">
        <!-- Header Navbar -->
        <header class="sticky top-0 z-30 zenova-glass border-b border-slate-300/70 dark:border-white/10">
          <div class="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 shrink-0">
              <button data-nav="home" class="flex items-center gap-2.5 text-start">
                <img src="${ZENOVA_LOGO_URL}" alt="ZENOVA" referrerpolicy="no-referrer" class="w-9 h-9 rounded-xl object-cover shadow-md border border-indigo-400/45" />
                <div>
                  <div class="text-base font-extrabold font-display tracking-wide leading-none zenova-gradient-text">ZENOVA</div>
                  <div class="text-[10px] zenova-muted font-semibold mt-0.5">${pickText(lang, 'زينوفا الذكية', 'Your AI World')}</div>
                </div>
              </button>
            </div>

            <!-- Desktop Navigation -->
            <nav class="hidden xl:flex items-center gap-1 overflow-x-auto">
              ${navItems
                .map(
                  (item) => `
                  <button data-nav="${item.id}" class="zenova-nav-pill px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                    activeView === item.id ? 'is-active' : 'opacity-85 hover:opacity-100'
                  }">
                    ${pickText(lang, item.ar, item.en)}
                  </button>
                `,
                )
                .join('')}
            </nav>

            <!-- Right Controls -->
            <div class="flex items-center gap-2 shrink-0">
              <button data-action="toggle-xr-mode" class="hidden sm:inline-flex px-3 py-1.5 rounded-xl text-xs font-extrabold bg-purple-600/15 dark:bg-purple-600/25 border border-purple-500/40 text-purple-800 dark:text-purple-200 hover:bg-purple-600/25 dark:hover:bg-purple-600/40 transition whitespace-nowrap" title="Spatial 3D / XR">
                XR
              </button>
              <button data-action="toggle-lang" class="zenova-btn-3d px-2.5 py-1.5 text-xs font-bold whitespace-nowrap">
                ${lang === 'ar' ? 'EN' : 'عربي'}
              </button>
              <button data-action="toggle-theme" class="zenova-btn-3d px-2.5 py-1.5 text-xs font-bold whitespace-nowrap" title="Theme">
                ${effectiveTheme === 'dark' ? '☀️' : '🌙'}
              </button>
              ${
                user
                  ? `<button data-nav="login" class="zenova-btn-3d flex items-center gap-2 px-2.5 py-1.5 text-xs font-semibold">
                      <span class="w-2 h-2 rounded-full ${isAdmin ? 'bg-amber-500' : 'bg-emerald-500'}"></span>
                      <span class="hidden sm:inline max-w-[110px] truncate">${esc(user.displayName || user.email || 'User')}</span>
                    </button>`
                  : `<button data-nav="login" class="zenova-glow-btn px-3.5 py-1.5 text-xs font-bold whitespace-nowrap">
                      ${pickText(lang, 'دخول', 'Sign In')}
                    </button>`
              }
              <button data-action="toggle-mobile-menu" class="xl:hidden zenova-btn-3d px-3 py-1.5 text-sm font-bold">
                ☰
              </button>
            </div>
          </div>

          ${
            st.mobileMenuOpen
              ? `<div class="xl:hidden border-t border-slate-300/70 dark:border-white/10 p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 zenova-glass-strong">
                  ${navItems
                    .map(
                      (item) => `
                      <button data-nav="${item.id}" class="zenova-nav-pill px-3 py-2 text-xs font-bold text-start ${
                        activeView === item.id ? 'is-active' : 'zenova-glass'
                      }">
                        ${pickText(lang, item.ar, item.en)}
                      </button>
                    `,
                    )
                    .join('')}
                  <button data-action="toggle-xr-mode" class="px-3 py-2 rounded-xl text-xs font-bold text-start bg-purple-600/15 dark:bg-purple-600/30 text-purple-800 dark:text-purple-200">
                    ${pickText(lang, 'وضع Spatial XR', 'Spatial XR Mode')}
                  </button>
                </div>`
              : ''
          }
        </header>

        <!-- Toast Alert -->
        ${
          st.toast
            ? `<div class="fixed ${toastBottomOffset} start-5 z-50 max-w-sm px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold border ${
                st.toast.tone === 'error'
                  ? 'bg-rose-950/95 border-rose-500/60 text-rose-100'
                  : st.toast.tone === 'success'
                    ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-100'
                    : 'bg-slate-900/95 border-indigo-400/50 text-white'
              }">
                ${esc(st.toast.text)}
              </div>`
            : ''
        }

        <!-- Main View Content -->
        <main class="flex-1">${pageHtml}</main>

        <!-- Unified Site Footer -->
        ${renderSiteFooter(p, lang)}

        <!-- Animated Bilingual Developer Ticker -->
        ${renderBottomTicker(effectiveAppearance, lang, false)}
      </div>
    `;

    // Floating Exit XR button injected when xrInteractiveMode is active
    if (st.xrInteractiveMode) {
      let exitBar = document.getElementById('zenova-xr-exit-bar');
      if (!exitBar) {
        exitBar = document.createElement('div');
        exitBar.id = 'zenova-xr-exit-bar';
        exitBar.className = 'fixed top-4 start-4 z-50 flex items-center gap-2';
        exitBar.innerHTML = `
          <button id="zenova-exit-xr-btn" class="px-4 py-2 rounded-full bg-slate-900/90 border border-indigo-400/50 text-white text-xs font-bold shadow-xl">
            ← ${pickText(lang, 'العودة لواجهة المنصة', 'Back to Web Platform')}
          </button>
        `;
        document.body.appendChild(exitBar);
        document.getElementById('zenova-exit-xr-btn')?.addEventListener('click', () => {
          store.setState({ xrInteractiveMode: false });
          this.xrScene.setSpatialCardVisible(false);
        });
      }
    } else {
      document.getElementById('zenova-xr-exit-bar')?.remove();
    }

    if (activeView === 'chat') {
      const scroller = document.getElementById('zenova-chat-scroll');
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    }

    if (this.lastFocusedId) {
      const restore = document.getElementById(this.lastFocusedId);
      if (restore && document.activeElement !== restore) {
        restore.focus();
      }
    }
  }

  private closeAllDropdowns(except?: HTMLElement | null): void {
    this.rootEl.querySelectorAll<HTMLElement>('.zenova-dropdown.is-open').forEach((dd) => {
      if (dd !== except) {
        dd.classList.remove('is-open');
        dd.querySelector<HTMLElement>('[data-dropdown-toggle]')?.setAttribute('aria-expanded', 'false');
      }
    });
  }

  private handleDropdownOptionClick(optionBtn: HTMLElement): void {
    const dropdown = optionBtn.closest<HTMLElement>('[data-dropdown]');
    if (!dropdown) return;

    const value = optionBtn.dataset.dropdownOption ?? '';
    const label = optionBtn.dataset.label ?? value;
    const sublabel = optionBtn.dataset.sublabel ?? '';
    const swatch = optionBtn.dataset.swatch ?? '';

    const hiddenInput = dropdown.querySelector<HTMLInputElement>('[data-dropdown-value-input]');
    if (hiddenInput) {
      hiddenInput.value = value;
    }

    const labelEl = dropdown.querySelector<HTMLElement>('[data-dropdown-label]');
    if (labelEl) labelEl.textContent = label;
    const sublabelEl = dropdown.querySelector<HTMLElement>('[data-dropdown-sublabel]');
    if (sublabelEl) sublabelEl.textContent = sublabel;
    const swatchEl = dropdown.querySelector<HTMLElement>('[data-dropdown-swatch]');
    if (swatchEl && swatch) swatchEl.style.background = swatch;

    dropdown.querySelectorAll<HTMLElement>('[data-dropdown-option]').forEach((opt) => {
      const active = opt === optionBtn;
      opt.classList.toggle('is-selected', active);
      opt.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    this.closeAllDropdowns();

    if (hiddenInput) {
      const appField = hiddenInput.dataset.dropdownAppearance as keyof AppearanceSettings | undefined;
      if (appField) {
        this.handleAppearanceFieldUpdate(appField, hiddenInput);
        return;
      }
      const action = hiddenInput.dataset.dropdownAction;
      if (action) {
        void this.handleChangeAction(action, hiddenInput);
      }
    }
  }

  private bindEvents(): void {
    document.addEventListener('click', (e) => {
      const t = e.target as HTMLElement | null;
      if (t && !t.closest('.zenova-dropdown')) {
        this.closeAllDropdowns();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeAllDropdowns();
      }
    });

    this.rootEl.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;

      const ddToggle = target.closest<HTMLElement>('[data-dropdown-toggle]');
      if (ddToggle) {
        const dropdown = ddToggle.closest<HTMLElement>('[data-dropdown]');
        if (dropdown) {
          const willOpen = !dropdown.classList.contains('is-open');
          this.closeAllDropdowns(dropdown);
          dropdown.classList.toggle('is-open', willOpen);
          ddToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        }
        return;
      }

      const ddOption = target.closest<HTMLElement>('[data-dropdown-option]');
      if (ddOption) {
        this.handleDropdownOptionClick(ddOption);
        return;
      }

      const navEl = target.closest<HTMLElement>('[data-nav]');
      if (navEl) {
        const view = navEl.dataset.nav as NavView;
        store.setState({
          activeView: view,
          mobileMenuOpen: false,
          adminPreviewMode: false,
        });
        return;
      }

      const actionEl = target.closest<HTMLElement>('[data-action]');
      if (!actionEl) return;
      void this.handleClickAction(actionEl);
    });

    this.rootEl.addEventListener('change', (e) => {
      const target = e.target as HTMLInputElement | HTMLSelectElement;
      const appField = target.dataset.appearanceField as keyof AppearanceSettings | undefined;
      if (appField) {
        this.handleAppearanceFieldUpdate(appField, target);
        return;
      }
      const action = target.dataset.action;
      if (!action) return;
      void this.handleChangeAction(action, target);
    });

    this.rootEl.addEventListener('input', (e) => {
      const target = e.target as HTMLInputElement | HTMLTextAreaElement;
      const appField = target.dataset.appearanceField as keyof AppearanceSettings | undefined;
      if (appField) {
        this.handleAppearanceFieldUpdate(appField, target);
        return;
      }
      const action = target.dataset.action;
      if (target.id === 'zenova-translate-source') {
        this.translateUi.sourceText = target.value;
      } else if (
        target.id === 'wa-recipient-name' ||
        target.id === 'wa-recipient-phone' ||
        target.id === 'wa-message-text'
      ) {
        this.syncWhatsappFormFromDom();
      } else if (action === 'search-conversations') {
        this.historySearch = target.value;
        this.scheduleRender();
      } else if (action === 'set-voice-speed') {
        const speed = Number(target.value);
        store.setState({ voiceSpeed: speed });
        this.liveVoice.setPlaybackRate(speed);
      } else if (action === 'set-voice-pitch') {
        store.setState({ voicePitch: Number(target.value) });
      }
    });

    this.rootEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target as HTMLFormElement;
      const formType = form.dataset.form;
      if (!formType) return;
      void this.handleFormSubmit(formType, form);
    });
  }

  private handleAppearanceFieldUpdate(
    field: keyof AppearanceSettings,
    target: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  ): void {
    const patch: Partial<AppearanceSettings> = {};
    if (field === 'tickerEnabled') {
      patch.tickerEnabled = (target as HTMLInputElement).checked;
    } else if (field === 'tickerSpeed') {
      patch.tickerSpeed = target.value as TickerSpeed;
    } else if (
      field === 'primaryColor' ||
      field === 'secondaryColor' ||
      field === 'accentColor' ||
      field === 'tickerBgStart' ||
      field === 'tickerBgEnd'
    ) {
      patch[field] = target.value;
      patch.presetId = 'custom';
    } else if (
      field === 'tickerDevName' ||
      field === 'tickerEmail' ||
      field === 'tickerWhatsapp' ||
      field === 'tickerTaglineAr' ||
      field === 'tickerTaglineEn'
    ) {
      patch[field] = target.value;
    }

    store.updateAppearanceDraftSilent(patch);
    const st = store.getState();
    const previewContainer = document.getElementById('zenova-appearance-preview');
    if (previewContainer) {
      previewContainer.innerHTML = renderAppearancePreviewBox(st.appearanceDraft, st.lang);
    }
    if (st.appearancePreviewActive && (field === 'tickerEnabled' || field === 'tickerSpeed')) {
      this.scheduleRender();
    }
  }

  private async handleClickAction(el: HTMLElement): Promise<void> {
    const action = el.dataset.action;
    const st = store.getState();

    switch (action) {
      case 'toggle-mobile-menu':
        store.setState({ mobileMenuOpen: !st.mobileMenuOpen });
        break;
      case 'toggle-lang': {
        const nextLang = st.lang === 'ar' ? 'en' : 'ar';
        store.setState({ lang: nextLang, langPref: nextLang });
        this.persistUserPrefsIfSignedIn();
        break;
      }
      case 'set-lang': {
        const l = (el.dataset.lang as 'ar' | 'en') || 'ar';
        store.setState({ lang: l, langPref: l });
        this.persistUserPrefsIfSignedIn();
        break;
      }
      case 'toggle-theme': {
        const nextTheme: ThemeMode = st.theme === 'dark' ? 'light' : 'dark';
        store.setState({ theme: nextTheme });
        this.persistUserPrefsIfSignedIn();
        break;
      }
      case 'set-theme': {
        const theme = (el.dataset.theme as ThemeMode) || 'dark';
        store.setState({ theme });
        this.persistUserPrefsIfSignedIn();
        break;
      }
      case 'set-draft-theme': {
        const theme = (el.dataset.theme as ThemeMode) || 'dark';
        store.setState({
          appearanceDraft: { ...st.appearanceDraft, theme },
        });
        break;
      }
      case 'select-design-model': {
        const modelId = el.dataset.modelId as DesignModelId | undefined;
        if (modelId) {
          store.setState({
            appearanceDraft: { ...st.appearanceDraft, designModel: modelId },
          });
        }
        break;
      }
      case 'select-appearance-preset': {
        const preset = APPEARANCE_PRESETS.find((pr) => pr.id === el.dataset.presetId);
        if (preset) {
          store.setState({
            appearanceDraft: {
              ...st.appearanceDraft,
              presetId: preset.id,
              primaryColor: preset.primaryColor,
              secondaryColor: preset.secondaryColor,
              accentColor: preset.accentColor,
              tickerBgStart: preset.tickerBgStart,
              tickerBgEnd: preset.tickerBgEnd,
            },
          });
        }
        break;
      }
      case 'toggle-appearance-preview': {
        store.setState({ appearancePreviewActive: !st.appearancePreviewActive });
        break;
      }
      case 'discard-appearance-draft': {
        store.setState({
          appearanceDraft: { ...st.appearance },
          appearancePreviewActive: false,
        });
        store.showToast(
          pickText(st.lang, 'تم التراجع عن المسودة وإعادة القيم المحفوظة.', 'Draft discarded.'),
          'info',
        );
        break;
      }
      case 'save-appearance': {
        store.saveAppearance(st.appearanceDraft);
        this.persistUserPrefsIfSignedIn();
        store.showToast(
          pickText(st.lang, 'تم حفظ وتطبيق إعدادات المظهر والشريط بنجاح.', 'Appearance and ticker settings saved!'),
          'success',
        );
        break;
      }
      case 'reset-appearance': {
        store.resetAppearance();
        this.persistUserPrefsIfSignedIn();
        store.showToast(
          pickText(st.lang, 'تمت استعادة الإعدادات الافتراضية للمظهر والشريط.', 'Default appearance settings restored.'),
          'info',
        );
        break;
      }
      case 'toggle-xr-mode': {
        const nextXr = !st.xrInteractiveMode;
        store.setState({ xrInteractiveMode: nextXr });
        this.xrScene.setSpatialCardVisible(nextXr);
        break;
      }
      case 'google-signin':
        try {
          await signInWithGoogle();
          store.showToast(pickText(st.lang, 'تم تسجيل الدخول بنجاح.', 'Signed in successfully.'), 'success');
        } catch (err) {
          store.showToast(err instanceof Error ? err.message : 'Sign-in failed', 'error');
        }
        break;
      case 'google-signout':
        await logOut();
        store.showToast(pickText(st.lang, 'تم تسجيل الخروج.', 'Signed out.'), 'info');
        break;
      case 'toggle-live-voice':
        await this.toggleLiveVoice();
        break;
      case 'interrupt-voice':
        this.liveVoice.interruptPlayback();
        break;
      case 'clear-live-transcript':
        store.setState({ liveHistory: [], liveInputBuffer: '', liveOutputBuffer: '' });
        break;
      case 'save-live-to-history':
        await this.saveLiveTranscriptToHistory();
        break;
      case 'select-assistant':
        if (el.dataset.assistant) {
          this.selectAssistant(el.dataset.assistant as AssistantId);
        }
        break;
      case 'select-assistant-and-voice':
        if (el.dataset.assistant) {
          this.selectAssistant(el.dataset.assistant as AssistantId);
          store.setState({ activeView: 'voice' });
          await this.toggleLiveVoice();
        }
        break;
      case 'select-assistant-and-chat':
        if (el.dataset.assistant) {
          this.selectAssistant(el.dataset.assistant as AssistantId);
          store.setState({ activeView: 'chat' });
        }
        break;
      case 'toggle-search-grounding':
        store.setState({ enableSearchGrounding: !st.enableSearchGrounding });
        break;
      case 'new-conversation':
      case 'new-conversation-nav':
        store.setState({
          activeConversationId: null,
          chatMessages: [],
          activeView: 'chat',
        });
        break;
      case 'quick-chat-prompt': {
        const prompt = el.dataset.prompt || '';
        if (prompt) await this.sendChatMessage(prompt);
        break;
      }
      case 'remove-chat-attachment': {
        const idx = Number(el.dataset.index);
        this.draftAttachments.splice(idx, 1);
        this.scheduleRender();
        break;
      }
      case 'dictate-to-chat':
        this.startQuickDictation('zenova-chat-input');
        break;
      case 'dictate-to-translate':
        this.startQuickDictation('zenova-translate-source');
        break;
      case 'set-task-filter': {
        const f = el.dataset.filter as FilesTasksViewState['taskFilter'];
        if (f) {
          this.filesTasksUi.taskFilter = f;
          this.scheduleRender();
        }
        break;
      }
      case 'translate-swap': {
        const srcEl = document.getElementById('zenova-translate-source') as HTMLTextAreaElement | null;
        if (srcEl) this.translateUi.sourceText = srcEl.value;
        const nextTarget = this.translateUi.targetLanguage === 'Arabic' ? 'English' : 'Arabic';
        this.translateUi.targetLanguage = nextTarget;
        this.translateUi.dialect =
          nextTarget === 'Arabic'
            ? 'Modern Standard Arabic (العربية الفصحى)'
            : 'Natural Professional English';
        if (this.translateUi.translatedText) {
          this.translateUi.sourceText = this.translateUi.translatedText;
          this.translateUi.translatedText = '';
        }
        this.scheduleRender();
        break;
      }
      case 'translate-copy':
        if (this.translateUi.translatedText) {
          await navigator.clipboard.writeText(this.translateUi.translatedText);
          store.showToast(pickText(st.lang, 'تم نسخ الترجمة.', 'Translation copied!'), 'success');
        }
        break;
      case 'translate-speak':
        if (this.translateUi.translatedText && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(this.translateUi.translatedText);
          utter.lang = this.translateUi.targetLanguage === 'Arabic' ? 'ar-SA' : 'en-US';
          utter.rate = st.voiceSpeed;
          utter.pitch = st.voicePitch;
          window.speechSynthesis.speak(utter);
        }
        break;
      case 'execute-tool-action': {
        const id = el.dataset.id;
        if (id) await this.executePendingToolAction(id);
        break;
      }
      case 'dismiss-tool-action': {
        const id = el.dataset.id;
        store.setState((prev) => ({
          pendingActions: prev.pendingActions.filter((a) => a.id !== id),
        }));
        break;
      }
      case 'open-conversation': {
        const id = el.dataset.id;
        if (id && st.user) {
          const msgs = await listConversationMessages(st.user.uid, id);
          store.setState({
            activeConversationId: id,
            chatMessages: msgs,
            activeView: 'chat',
          });
        }
        break;
      }
      case 'rename-conversation': {
        const id = el.dataset.id;
        const current = el.dataset.title || '';
        if (id && st.user) {
          const nextTitle = window.prompt(
            pickText(st.lang, 'أدخل الاسم الجديد للمحادثة:', 'Enter new conversation title:'),
            current,
          );
          if (nextTitle && nextTitle.trim()) {
            await renameConversation(st.user.uid, id, nextTitle.trim());
            const conversations = await listConversations(st.user.uid);
            store.setState({ conversations });
          }
        }
        break;
      }
      case 'delete-conversation': {
        const id = el.dataset.id;
        if (id && st.user) {
          await deleteConversation(st.user.uid, id);
          const conversations = await listConversations(st.user.uid);
          store.setState({
            conversations,
            ...(st.activeConversationId === id ? { activeConversationId: null, chatMessages: [] } : {}),
          });
        }
        break;
      }
      case 'delete-memory': {
        const idx = Number(el.dataset.index);
        const nextMemories = st.memories.filter((_, i) => i !== idx);
        store.setState({ memories: nextMemories });
        this.persistUserPrefsIfSignedIn();
        break;
      }
      case 'delete-task': {
        const id = el.dataset.id;
        if (id) {
          if (st.user) await deleteUserTask(st.user.uid, id);
          store.setState((prev) => ({ tasks: prev.tasks.filter((t) => t.id !== id) }));
        }
        break;
      }
      case 'delete-user-file': {
        const id = el.dataset.id;
        const storagePath = el.dataset.storage;
        if (id && st.user) {
          await deleteUserFileRecord(st.user.uid, id, storagePath);
          store.setState((prev) => ({ files: prev.files.filter((f) => f.id !== id) }));
        }
        break;
      }
      case 'open-whatsapp-direct': {
        this.syncWhatsappFormFromDom();
        if (!this.waDraftForm.approved) {
          store.showToast(
            pickText(st.lang, 'يرجى تحديد مربع الموافقة على الرسالة أولاً.', 'Please check the explicit approval box first.'),
            'error',
          );
          return;
        }
        const url = buildDeveloperWhatsAppUrl(
          this.waDraftForm.recipientPhone || st.developerProfile.whatsappNumber,
          this.waDraftForm.messageText,
        );
        window.open(url, '_blank', 'noopener,noreferrer');
        if (st.user && this.waDraftForm.messageText.trim()) {
          await createWhatsappDraft(st.user.uid, {
            recipientName: this.waDraftForm.recipientName,
            recipientPhone: this.waDraftForm.recipientPhone,
            messageText: this.waDraftForm.messageText,
            status: 'opened_wa',
          });
          store.setState({ whatsappDrafts: await listWhatsappDrafts(st.user.uid) });
        }
        break;
      }
      case 'send-whatsapp-cloud': {
        this.syncWhatsappFormFromDom();
        if (!this.waDraftForm.approved) {
          store.showToast(
            pickText(st.lang, 'الموافقة الصريحة مطلوبة قبل الإرسال.', 'Explicit approval is required before sending.'),
            'error',
          );
          return;
        }
        const res = await sendWhatsAppCloudMessage({
          to: this.waDraftForm.recipientPhone,
          messageText: this.waDraftForm.messageText,
          approved: true,
        });
        if (!res.sent) {
          store.showToast(res.error || 'WhatsApp Cloud API send failed.', 'error');
        } else {
          store.showToast(pickText(st.lang, 'تم إرسال الرسالة عبر WhatsApp Cloud API بنجاح.', 'Sent via WhatsApp Cloud API!'), 'success');
          if (st.user) {
            await createWhatsappDraft(st.user.uid, {
              recipientName: this.waDraftForm.recipientName,
              recipientPhone: this.waDraftForm.recipientPhone,
              messageText: this.waDraftForm.messageText,
              status: 'sent_cloud_api',
            });
            store.setState({ whatsappDrafts: await listWhatsappDrafts(st.user.uid) });
          }
        }
        break;
      }
      case 'save-whatsapp-draft': {
        this.syncWhatsappFormFromDom();
        if (!st.user) {
          store.showToast(pickText(st.lang, 'سجل الدخول لحفظ المسودات في حسابك.', 'Sign in to save drafts.'), 'error');
          return;
        }
        if (!this.waDraftForm.messageText.trim()) return;
        await createWhatsappDraft(st.user.uid, {
          recipientName: this.waDraftForm.recipientName,
          recipientPhone: this.waDraftForm.recipientPhone,
          messageText: this.waDraftForm.messageText,
          status: 'draft',
        });
        store.setState({ whatsappDrafts: await listWhatsappDrafts(st.user.uid) });
        store.showToast(pickText(st.lang, 'تم حفظ المسودة.', 'Draft saved.'), 'success');
        break;
      }
      case 'load-whatsapp-draft': {
        const d = st.whatsappDrafts.find((x) => x.id === el.dataset.id);
        if (d) {
          this.waDraftForm = {
            recipientName: d.recipientName || '',
            recipientPhone: d.recipientPhone || '',
            messageText: d.messageText,
            approved: false,
          };
          this.scheduleRender();
        }
        break;
      }
      case 'delete-whatsapp-draft': {
        if (st.user && el.dataset.id) {
          await deleteWhatsappDraft(st.user.uid, el.dataset.id);
          store.setState({ whatsappDrafts: await listWhatsappDrafts(st.user.uid) });
        }
        break;
      }
      case 'export-workspace-backup': {
        const payload = {
          exportedAt: new Date().toISOString(),
          preferences: {
            language: st.langPref,
            theme: st.theme,
            assistant: st.activeAssistantId,
            memories: st.memories,
          },
          conversations: st.conversations,
          tasks: st.tasks,
          files: st.files,
          whatsappDrafts: st.whatsappDrafts,
        };
        this.downloadJson('zenova-workspace-backup.json', payload);
        break;
      }
      case 'print-cv':
        window.print();
        break;
      case 'admin-tab':
        this.adminTab = (el.dataset.tab as AdminTab) || 'profile';
        this.adminEditing = null;
        this.scheduleRender();
        break;
      case 'admin-cancel-edit':
        this.adminEditing = null;
        this.scheduleRender();
        break;
      case 'admin-edit-qual':
        if (el.dataset.id) {
          this.adminEditing = { tab: 'qualifications', id: el.dataset.id };
          this.scheduleRender();
        }
        break;
      case 'admin-edit-cert':
        if (el.dataset.id) {
          this.adminEditing = { tab: 'certificates', id: el.dataset.id };
          this.scheduleRender();
        }
        break;
      case 'admin-edit-exp':
        if (el.dataset.id) {
          this.adminEditing = { tab: 'experiences', id: el.dataset.id };
          this.scheduleRender();
        }
        break;
      case 'admin-edit-skill':
        if (el.dataset.id) {
          this.adminEditing = { tab: 'skills', id: el.dataset.id };
          this.scheduleRender();
        }
        break;
      case 'admin-edit-project':
        if (el.dataset.id) {
          this.adminEditing = { tab: 'projects', id: el.dataset.id };
          this.scheduleRender();
        }
        break;
      case 'preview-developer-page':
        store.setState({ activeView: 'developer', adminPreviewMode: true });
        break;
      case 'export-portfolio-backup':
        this.downloadJson('zenova-developer-portfolio-backup.json', {
          exportedAt: new Date().toISOString(),
          profile: st.developerProfile,
          qualifications: st.qualifications,
          certificates: st.certificates,
          experiences: st.experiences,
          skills: st.skills,
          projects: st.projects,
        });
        break;
      case 'admin-toggle-qual': {
        const q = st.qualifications.find((x) => x.id === el.dataset.id);
        if (q) {
          await saveQualification({ ...q, visible: !q.visible });
          await this.refreshPortfolio(true);
        }
        break;
      }
      case 'admin-delete-qual':
        if (el.dataset.id) {
          await deleteStorageFile(el.dataset.storage);
          await deleteQualification(el.dataset.id);
          if (this.adminEditing?.id === el.dataset.id) this.adminEditing = null;
          await this.refreshPortfolio(true);
        }
        break;
      case 'admin-toggle-cert': {
        const c = st.certificates.find((x) => x.id === el.dataset.id);
        if (c) {
          await saveCertificate({ ...c, visible: !c.visible });
          await this.refreshPortfolio(true);
        }
        break;
      }
      case 'admin-delete-cert':
        if (el.dataset.id) {
          await deleteStorageFile(el.dataset.storage);
          await deleteCertificate(el.dataset.id);
          if (this.adminEditing?.id === el.dataset.id) this.adminEditing = null;
          await this.refreshPortfolio(true);
        }
        break;
      case 'admin-toggle-exp': {
        const ex = st.experiences.find((x) => x.id === el.dataset.id);
        if (ex) {
          await saveExperience({ ...ex, visible: !ex.visible });
          await this.refreshPortfolio(true);
        }
        break;
      }
      case 'admin-delete-exp':
        if (el.dataset.id) {
          await deleteExperience(el.dataset.id);
          if (this.adminEditing?.id === el.dataset.id) this.adminEditing = null;
          await this.refreshPortfolio(true);
        }
        break;
      case 'admin-toggle-skill': {
        const sk = st.skills.find((x) => x.id === el.dataset.id);
        if (sk) {
          await saveSkill({ ...sk, visible: !sk.visible });
          await this.refreshPortfolio(true);
        }
        break;
      }
      case 'admin-delete-skill':
        if (el.dataset.id) {
          await deleteSkill(el.dataset.id);
          if (this.adminEditing?.id === el.dataset.id) this.adminEditing = null;
          await this.refreshPortfolio(true);
        }
        break;
      case 'admin-toggle-project': {
        const pr = st.projects.find((x) => x.id === el.dataset.id);
        if (pr) {
          await saveProject({ ...pr, visible: !pr.visible });
          await this.refreshPortfolio(true);
        }
        break;
      }
      case 'admin-delete-project':
        if (el.dataset.id) {
          await deleteStorageFile(el.dataset.storage);
          await deleteProject(el.dataset.id);
          if (this.adminEditing?.id === el.dataset.id) this.adminEditing = null;
          await this.refreshPortfolio(true);
        }
        break;
    }
  }

  private async handleChangeAction(
    action: string,
    target: HTMLInputElement | HTMLSelectElement,
  ): Promise<void> {
    const st = store.getState();

    if (action === 'select-assistant-select') {
      this.selectAssistant(target.value as AssistantId);
    } else if (action === 'translate-target-change') {
      const nextTarget = target.value === 'Arabic' ? 'Arabic' : 'English';
      this.translateUi.targetLanguage = nextTarget;
      this.translateUi.dialect =
        nextTarget === 'Arabic'
          ? 'Modern Standard Arabic (العربية الفصحى)'
          : 'Natural Professional English';
      this.scheduleRender();
    } else if (action === 'set-lang-pref') {
      const pref = target.value as LanguagePreference;
      store.setState({
        langPref: pref,
        ...(pref === 'ar' || pref === 'en' ? { lang: pref } : {}),
      });
      this.persistUserPrefsIfSignedIn();
    } else if (action === 'toggle-memory-consent') {
      store.setState({ memoryConsent: (target as HTMLInputElement).checked });
      this.persistUserPrefsIfSignedIn();
    } else if (action === 'toggle-save-history') {
      store.setState({ saveHistory: (target as HTMLInputElement).checked });
      this.persistUserPrefsIfSignedIn();
    } else if (action === 'toggle-task') {
      const id = target.dataset.id;
      const checked = (target as HTMLInputElement).checked;
      if (id) {
        if (st.user) await toggleUserTask(st.user.uid, id, checked);
        store.setState((prev) => ({
          tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: checked } : t)),
        }));
      }
    } else if (action === 'attach-chat-file') {
      const files = (target as HTMLInputElement).files;
      if (!files) return;
      for (const f of Array.from(files).slice(0, 4)) {
        const base64Data = await fileToBase64(f);
        this.draftAttachments.push({
          name: f.name,
          mimeType: f.type || 'application/octet-stream',
          sizeBytes: f.size,
          base64Data,
        });
      }
      this.scheduleRender();
    } else if (action === 'admin-upload-photo' && st.isAdmin) {
      const file = (target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        store.showToast(pickText(st.lang, 'جاري رفع الصورة...', 'Uploading photo...'), 'info');
        const uploaded = await uploadFileToStorage('developer/photo', file);
        await deleteStorageFile(st.developerProfile.photoStoragePath);
        const updated = {
          ...st.developerProfile,
          photoUrl: uploaded.url,
          photoStoragePath: uploaded.storagePath,
        };
        await saveDeveloperProfile(updated);
        store.setState({ developerProfile: updated });
        store.showToast(pickText(st.lang, 'تم تحديث الصورة الشخصية.', 'Profile photo updated!'), 'success');
      } catch (err) {
        store.showToast(
          err instanceof Error
            ? `Storage upload error: ${err.message}`
            : 'Storage upload failed.',
          'error',
        );
      }
    } else if (action === 'admin-upload-cv' && st.isAdmin) {
      const file = (target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        store.showToast(pickText(st.lang, 'جاري رفع السيرة الذاتية...', 'Uploading CV PDF...'), 'info');
        const uploaded = await uploadFileToStorage('developer/cv', file);
        await deleteStorageFile(st.developerProfile.cvStoragePath);
        const updated = {
          ...st.developerProfile,
          cvUrl: uploaded.url,
          cvFileName: file.name,
          cvStoragePath: uploaded.storagePath,
        };
        await saveDeveloperProfile(updated);
        store.setState({ developerProfile: updated });
        store.showToast(pickText(st.lang, 'تم رفع السيرة الذاتية بنجاح.', 'CV PDF uploaded!'), 'success');
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'CV upload failed.', 'error');
      }
    }
  }

  private async handleFormSubmit(formType: string, form: HTMLFormElement): Promise<void> {
    const st = store.getState();
    const fd = new FormData(form);

    if (formType === 'chat-send') {
      const msg = String(fd.get('message') || '').trim();
      if (!msg && this.draftAttachments.length === 0) return;
      const input = form.querySelector<HTMLInputElement>('input[name="message"]');
      if (input) input.value = '';
      await this.sendChatMessage(msg);
    } else if (formType === 'live-hint') {
      const hint = String(fd.get('hint') || '').trim();
      if (hint) {
        this.liveVoice.sendTextHint(hint);
        form.reset();
      }
    } else if (formType === 'add-memory' && st.user) {
      const mem = String(fd.get('memory') || '').trim();
      if (!mem) return;
      const next = [...st.memories, mem].slice(0, 30);
      store.setState({ memories: next });
      this.persistUserPrefsIfSignedIn();
      form.reset();
    } else if (formType === 'translate-submit') {
      const sourceText = String(fd.get('sourceText') || '').trim();
      const targetLanguage =
        String(fd.get('targetLanguage') || 'English') === 'Arabic' ? 'Arabic' : 'English';
      const dialect = String(fd.get('dialect') || 'Modern Standard Arabic');
      if (!sourceText) return;
      this.translateUi = {
        ...this.translateUi,
        sourceText,
        targetLanguage,
        dialect,
        busy: true,
      };
      this.scheduleRender();
      try {
        const res = await translateWithGemini({
          text: sourceText,
          targetLanguage,
          dialect,
        });
        this.translateUi.translatedText = res.translation;
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Translation failed.', 'error');
      } finally {
        this.translateUi.busy = false;
        this.scheduleRender();
      }
    } else if (formType === 'ai-accounting-helper') {
      const query = String(fd.get('query') || '').trim();
      if (!query) return;
      const acctLines = st.tasks
        .filter((t) => t.category === 'accounting' || t.category === 'schedule')
        .slice(0, 25)
        .map((t) => `- [${t.category}] ${t.title} ${t.notes ? `(${t.notes})` : ''} ${t.dueDate || ''}`)
        .join('\n');
      this.filesTasksUi.financialBusy = true;
      this.scheduleRender();
      try {
        const res = await sendChatToGemini({
          assistantId: 'yousef',
          messages: [],
          newMessage: `User accounting/schedule context:\n${acctLines || '(No saved entries yet)'}\n\nRequest: ${query}`,
          language: st.langPref,
          enableSearch: false,
        });
        this.filesTasksUi.financialAnalysis = res.text;
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Analysis failed.', 'error');
      } finally {
        this.filesTasksUi.financialBusy = false;
        this.scheduleRender();
      }
    } else if (formType === 'add-task') {
      const title = String(fd.get('title') || '').trim();
      const notes = String(fd.get('notes') || '').trim();
      const dueDate = String(fd.get('dueDate') || '').trim();
      const category = (String(fd.get('category') || 'task') as 'task' | 'schedule' | 'accounting');
      if (!title) return;
      if (st.user) {
        await createUserTask(st.user.uid, {
          title,
          notes,
          category,
          dueDate,
          completed: false,
        });
        store.setState({ tasks: await listUserTasks(st.user.uid) });
      } else {
        store.setState((prev) => ({
          tasks: [
            {
              id: `local_${Date.now()}`,
              ownerId: 'local',
              title,
              notes,
              category,
              dueDate,
              completed: false,
              updatedAtMs: Date.now(),
            },
            ...prev.tasks,
          ],
        }));
      }
      form.reset();
      store.showToast(pickText(st.lang, 'تمت إضافة المهمة.', 'Task added.'), 'success');
    } else if (formType === 'analyze-file') {
      const file = (form.querySelector('input[type="file"]') as HTMLInputElement)?.files?.[0];
      const prompt = String(fd.get('prompt') || '').trim();
      if (!file) return;
      try {
        store.showToast(pickText(st.lang, 'جاري تحليل الملف بواسطة Gemini...', 'Analyzing file with Gemini...'), 'info');
        const base64Data = await fileToBase64(file);
        const result = await analyzeFileWithGemini({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          base64Data,
          prompt,
          language: st.langPref,
        });

        let storageUrl = '';
        let storagePath = '';
        if (st.user) {
          try {
            const up = await uploadFileToStorage(`users/${st.user.uid}/files`, file);
            storageUrl = up.url;
            storagePath = up.storagePath;
          } catch {
            // Storage optional if bucket rules not initialized
          }
          await saveUserFileRecord(st.user.uid, {
            name: file.name,
            mimeType: file.type || 'application/octet-stream',
            sizeBytes: file.size,
            summary: result.summary,
            storageUrl,
            storagePath,
          });
          store.setState({ files: await listUserFiles(st.user.uid) });
        } else {
          store.setState((prev) => ({
            files: [
              {
                id: `local_${Date.now()}`,
                ownerId: 'local',
                name: file.name,
                mimeType: file.type || 'application/octet-stream',
                sizeBytes: file.size,
                summary: result.summary,
                createdAtMs: Date.now(),
              },
              ...prev.files,
            ],
          }));
        }
        form.reset();
        store.showToast(pickText(st.lang, 'تم تحليل الملف وحفظ الملخص.', 'File analyzed successfully.'), 'success');
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Analysis failed.', 'error');
      }
    } else if (formType === 'ai-draft-whatsapp') {
      const prompt = String(fd.get('prompt') || '').trim();
      if (!prompt) return;
      try {
        const res = await sendChatToGemini({
          assistantId: st.activeAssistantId,
          messages: [],
          newMessage: `Draft ONLY the ready-to-send WhatsApp message text (no preamble) for: ${prompt}`,
          language: st.langPref,
          enableSearch: false,
        });
        this.waDraftForm.messageText = res.text.trim();
        this.waDraftForm.approved = false;
        this.scheduleRender();
        store.showToast(pickText(st.lang, 'تم تجهيز مسودة واتساب للمراجعة.', 'WhatsApp draft prepared for review.'), 'success');
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Draft failed.', 'error');
      }
    } else if (formType === 'admin-save-profile' && st.isAdmin) {
      try {
        const photoUrlInput = String(fd.get('photoUrl') || '').trim();
        const cvUrlInput = String(fd.get('cvUrl') || '').trim();
        const updated = {
          ...st.developerProfile,
          photoUrl: photoUrlInput,
          cvUrl: cvUrlInput,
          fullNameAr: String(fd.get('fullNameAr') || '').trim(),
          fullNameEn: String(fd.get('fullNameEn') || '').trim(),
          headlineAr: String(fd.get('headlineAr') || '').trim(),
          headlineEn: String(fd.get('headlineEn') || '').trim(),
          bioAr: String(fd.get('bioAr') || '').trim(),
          bioEn: String(fd.get('bioEn') || '').trim(),
          storyAr: String(fd.get('storyAr') || '').trim(),
          storyEn: String(fd.get('storyEn') || '').trim(),
          interestsAr: String(fd.get('interestsAr') || '').trim(),
          interestsEn: String(fd.get('interestsEn') || '').trim(),
          visionAr: String(fd.get('visionAr') || '').trim(),
          visionEn: String(fd.get('visionEn') || '').trim(),
          missionAr: String(fd.get('missionAr') || '').trim(),
          missionEn: String(fd.get('missionEn') || '').trim(),
        };
        await saveDeveloperProfile(updated);
        store.setState({ developerProfile: updated });
        store.showToast(pickText(st.lang, 'تم حفظ ونشر بيانات المطور.', 'Developer profile published!'), 'success');
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Save profile failed.', 'error');
      }
    } else if (formType === 'admin-save-contact' && st.isAdmin) {
      const email = String(fd.get('email') || '').trim();
      const emailCheck = validateEmailAddress(email);
      if (!emailCheck.valid) {
        store.showToast(
          pickText(st.lang, emailCheck.warningAr || 'بريد غير صالح', emailCheck.warningEn || 'Invalid email'),
          'error',
        );
        return;
      }
      const vis = { ...DEFAULT_DEVELOPER_PROFILE.visibleSections };
      (Object.keys(vis) as Array<keyof typeof vis>).forEach((k) => {
        vis[k] = fd.get(`vis_${k}`) === 'on';
      });
      const updated = {
        ...st.developerProfile,
        whatsappNumber: String(fd.get('whatsappNumber') || '').trim(),
        email,
        linkedinUrl: String(fd.get('linkedinUrl') || '').trim(),
        githubUrl: String(fd.get('githubUrl') || '').trim(),
        websiteUrl: String(fd.get('websiteUrl') || '').trim(),
        visibleSections: vis,
      };
      await saveDeveloperProfile(updated);
      store.setState({ developerProfile: updated });
      store.showToast(pickText(st.lang, 'تم حفظ إعدادات التواصل والظهور.', 'Contact & visibility saved!'), 'success');
    } else if (formType === 'admin-save-qualification' && st.isAdmin) {
      try {
        const editId = String(fd.get('id') || '').trim();
        const existing = editId ? st.qualifications.find((q) => q.id === editId) : undefined;
        const file = (form.querySelector('input[type="file"]') as HTMLInputElement)?.files?.[0];
        let fileUrl = String(fd.get('fileUrl') || existing?.fileUrl || '').trim();
        let fileName = existing?.fileName || '';
        let fileType = existing?.fileType || '';
        let storagePath = existing?.storagePath || '';
        if (file) {
          const up = await uploadFileToStorage('developer/qualifications', file);
          if (existing?.storagePath) await deleteStorageFile(existing.storagePath);
          fileUrl = up.url;
          storagePath = up.storagePath;
          fileName = file.name;
          fileType = file.type;
        }
        await saveQualification({
          ...(existing ? { id: existing.id } : {}),
          title: String(fd.get('title') || ''),
          institution: String(fd.get('institution') || ''),
          major: String(fd.get('major') || ''),
          year: String(fd.get('year') || ''),
          description: String(fd.get('description') || ''),
          fileUrl,
          fileName,
          fileType,
          storagePath,
          visible: existing ? existing.visible : true,
          order: existing ? existing.order : st.qualifications.length,
        });
        this.adminEditing = null;
        await this.refreshPortfolio(true);
        form.reset();
        store.showToast(
          pickText(st.lang, existing ? 'تم تحديث المؤهل العلمي.' : 'تمت إضافة المؤهل العلمي.', existing ? 'Qualification updated!' : 'Qualification added!'),
          'success',
        );
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Save qualification failed.', 'error');
      }
    } else if (formType === 'admin-save-certificate' && st.isAdmin) {
      try {
        const editId = String(fd.get('id') || '').trim();
        const existing = editId ? st.certificates.find((c) => c.id === editId) : undefined;
        const file = (form.querySelector('input[type="file"]') as HTMLInputElement)?.files?.[0];
        let fileUrl = String(fd.get('fileUrl') || existing?.fileUrl || '').trim();
        let fileName = existing?.fileName || '';
        let fileType = existing?.fileType || '';
        let storagePath = existing?.storagePath || '';
        if (file) {
          const up = await uploadFileToStorage('developer/certificates', file);
          if (existing?.storagePath) await deleteStorageFile(existing.storagePath);
          fileUrl = up.url;
          storagePath = up.storagePath;
          fileName = file.name;
          fileType = file.type;
        }
        await saveCertificate({
          ...(existing ? { id: existing.id } : {}),
          title: String(fd.get('title') || ''),
          issuer: String(fd.get('issuer') || ''),
          issueDate: String(fd.get('issueDate') || ''),
          description: String(fd.get('description') || ''),
          fileUrl,
          fileName,
          fileType,
          storagePath,
          visible: existing ? existing.visible : true,
          order: existing ? existing.order : st.certificates.length,
        });
        this.adminEditing = null;
        await this.refreshPortfolio(true);
        form.reset();
        store.showToast(
          pickText(st.lang, existing ? 'تم تحديث الشهادة.' : 'تمت إضافة الشهادة.', existing ? 'Certificate updated!' : 'Certificate added!'),
          'success',
        );
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Save certificate failed.', 'error');
      }
    } else if (formType === 'admin-save-experience' && st.isAdmin) {
      try {
        const editId = String(fd.get('id') || '').trim();
        const existing = editId ? st.experiences.find((e) => e.id === editId) : undefined;
        await saveExperience({
          ...(existing ? { id: existing.id } : {}),
          jobTitle: String(fd.get('jobTitle') || ''),
          organization: String(fd.get('organization') || ''),
          duration: String(fd.get('duration') || ''),
          responsibilities: String(fd.get('responsibilities') || ''),
          skillsLearned: String(fd.get('skillsLearned') || ''),
          visible: existing ? existing.visible : true,
          order: existing ? existing.order : st.experiences.length,
        });
        this.adminEditing = null;
        await this.refreshPortfolio(true);
        form.reset();
        store.showToast(
          pickText(st.lang, existing ? 'تم تحديث الخبرة العملية.' : 'تمت إضافة الخبرة العملية.', existing ? 'Experience updated!' : 'Experience added!'),
          'success',
        );
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Save experience failed.', 'error');
      }
    } else if (formType === 'admin-save-skill' && st.isAdmin) {
      try {
        const editId = String(fd.get('id') || '').trim();
        const existing = editId ? st.skills.find((s) => s.id === editId) : undefined;
        await saveSkill({
          ...(existing ? { id: existing.id } : {}),
          category: String(fd.get('category') || 'ai') as SkillCategory,
          name: String(fd.get('name') || ''),
          level: Number(fd.get('level') || 85),
          visible: existing ? existing.visible : true,
          order: existing ? existing.order : st.skills.length,
        });
        this.adminEditing = null;
        await this.refreshPortfolio(true);
        form.reset();
        store.showToast(
          pickText(st.lang, existing ? 'تم تحديث المهارة.' : 'تمت إضافة المهارة.', existing ? 'Skill updated!' : 'Skill added!'),
          'success',
        );
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Save skill failed.', 'error');
      }
    } else if (formType === 'admin-save-project' && st.isAdmin) {
      try {
        const editId = String(fd.get('id') || '').trim();
        const existing = editId ? st.projects.find((pr) => pr.id === editId) : undefined;
        const file = (form.querySelector('input[type="file"]') as HTMLInputElement)?.files?.[0];
        let imageUrl = String(fd.get('imageUrl') || existing?.imageUrl || '').trim();
        let storagePath = existing?.storagePath || '';
        if (file) {
          const up = await uploadFileToStorage('developer/projects', file);
          if (existing?.storagePath) await deleteStorageFile(existing.storagePath);
          imageUrl = up.url;
          storagePath = up.storagePath;
        }
        const techRaw = String(fd.get('technologies') || '');
        const technologies = techRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 12);
        await saveProject({
          ...(existing ? { id: existing.id } : {}),
          title: String(fd.get('title') || ''),
          description: String(fd.get('description') || ''),
          imageUrl,
          storagePath,
          projectUrl: String(fd.get('projectUrl') || ''),
          technologies,
          completionDate: String(fd.get('completionDate') || ''),
          visible: existing ? existing.visible : true,
          order: existing ? existing.order : st.projects.length,
        });
        this.adminEditing = null;
        await this.refreshPortfolio(true);
        form.reset();
        store.showToast(
          pickText(st.lang, existing ? 'تم تحديث المشروع.' : 'تمت إضافة المشروع.', existing ? 'Project updated!' : 'Project added!'),
          'success',
        );
      } catch (err) {
        store.showToast(err instanceof Error ? err.message : 'Save project failed.', 'error');
      }
    }
  }

  private async sendChatMessage(text: string): Promise<void> {
    const st = store.getState();
    const attachmentsToSend = [...this.draftAttachments];
    this.draftAttachments = [];

    const userMsg: ChatMessageRecord = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text || `[${attachmentsToSend.map((a) => a.name).join(', ')}]`,
      attachmentNames: attachmentsToSend.map((a) => a.name),
      createdAtMs: Date.now(),
    };

    const historyBefore = st.chatMessages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    store.setState({
      chatMessages: [...st.chatMessages, userMsg],
      chatBusy: true,
    });

    try {
      const response = await sendChatToGemini({
        assistantId: st.activeAssistantId,
        messages: historyBefore,
        newMessage: text,
        attachments: attachmentsToSend.map((a) => ({
          mimeType: a.mimeType,
          data: a.base64Data,
          name: a.name,
        })),
        memories: st.memoryConsent ? st.memories : [],
        language: st.langPref,
        enableSearch: st.enableSearchGrounding,
      });

      const toolActions: PendingToolAction[] = (response.functionCalls || []).map((fc) => ({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: fc.name,
        args: fc.args,
      }));

      const assistantMsg: ChatMessageRecord = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content:
          response.text ||
          (toolActions.length > 0
            ? pickText(st.lang, 'تم تجهيز الإجراء التالي لمراجعتك وموافقتك:', 'Prepared the following action for your review:')
            : ''),
        assistantId: st.activeAssistantId,
        sources: response.sources,
        toolActions,
        createdAtMs: Date.now(),
      };

      const nextMessages = [...store.getState().chatMessages, assistantMsg];
      store.setState((prev) => ({
        chatMessages: nextMessages,
        chatBusy: false,
        pendingActions: [...prev.pendingActions, ...toolActions].slice(-8),
      }));

      // Save to Firestore if signed in and history saving enabled
      const latest = store.getState();
      if (latest.user && latest.saveHistory) {
        let convId = latest.activeConversationId;
        if (!convId) {
          convId = await createConversation(
            latest.user.uid,
            userMsg.content.slice(0, 60),
            latest.activeAssistantId,
            latest.langPref,
          );
          store.setState({ activeConversationId: convId });
        }
        await appendConversationMessage(
          latest.user.uid,
          convId,
          {
            role: 'user',
            content: userMsg.content,
            assistantId: latest.activeAssistantId,
            attachmentNames: userMsg.attachmentNames,
          },
          nextMessages.length - 1,
        );
        await appendConversationMessage(
          latest.user.uid,
          convId,
          {
            role: 'assistant',
            content: assistantMsg.content,
            assistantId: latest.activeAssistantId,
          },
          nextMessages.length,
        );
        const conversations = await listConversations(latest.user.uid);
        store.setState({ conversations });
      }
    } catch (err) {
      store.setState({ chatBusy: false });
      store.showToast(err instanceof Error ? err.message : 'Chat error', 'error');
    }
  }

  private async executePendingToolAction(actionId: string): Promise<void> {
    const st = store.getState();
    const action = st.pendingActions.find((a) => a.id === actionId);
    if (!action) return;

    if (action.name === 'prepare_whatsapp') {
      this.waDraftForm = {
        recipientName: action.args.recipientName || '',
        recipientPhone: action.args.recipientPhone || '',
        messageText: action.args.messageText || '',
        approved: false,
      };
      store.setState({
        activeView: 'whatsapp',
        pendingActions: st.pendingActions.filter((a) => a.id !== actionId),
      });
      store.showToast(
        pickText(st.lang, 'انتقلنا إلى قسم واتساب لمراجعة الرسالة والموافقة قبل الإرسال.', 'Opened WhatsApp Assistant for your review.'),
        'info',
      );
    } else if (action.name === 'prepare_email') {
      const to = action.args.to || '';
      const subject = encodeURIComponent(action.args.subject || '');
      const body = encodeURIComponent(action.args.body || '');
      window.open(`mailto:${to}?subject=${subject}&body=${body}`, '_blank');
      store.setState({
        pendingActions: st.pendingActions.filter((a) => a.id !== actionId),
      });
    } else if (action.name === 'create_task') {
      const title = action.args.title || 'New Task';
      const notes = action.args.notes || '';
      const category = (action.args.category as 'task' | 'schedule' | 'accounting') || 'task';
      const dueDate = action.args.dueDate || '';
      if (st.user) {
        await createUserTask(st.user.uid, {
          title,
          notes,
          category,
          dueDate,
          completed: false,
        });
        store.setState({ tasks: await listUserTasks(st.user.uid) });
      } else {
        store.setState((prev) => ({
          tasks: [
            {
              id: `local_${Date.now()}`,
              ownerId: 'local',
              title,
              notes,
              category,
              dueDate,
              completed: false,
              updatedAtMs: Date.now(),
            },
            ...prev.tasks,
          ],
        }));
      }
      store.setState((prev) => ({
        pendingActions: prev.pendingActions.filter((a) => a.id !== actionId),
      }));
      store.showToast(pickText(st.lang, 'تم حفظ المهمة في قائمتك.', 'Task saved!'), 'success');
    }
  }

  private async saveLiveTranscriptToHistory(): Promise<void> {
    const st = store.getState();
    const lines = [
      ...st.liveHistory,
      ...(st.liveInputBuffer.trim() ? [{ speaker: 'user' as const, text: st.liveInputBuffer.trim() }] : []),
      ...(st.liveOutputBuffer.trim() ? [{ speaker: 'assistant' as const, text: st.liveOutputBuffer.trim() }] : []),
    ];
    if (lines.length === 0) return;

    if (!st.user) {
      store.showToast(
        pickText(st.lang, 'سجّل الدخول أولاً لحفظ الحوارات الصوتية في السجل السحابي.', 'Sign in first to save voice transcripts to cloud history.'),
        'info',
      );
      store.setState({ activeView: 'login' });
      return;
    }

    try {
      const firstLine = lines[0].text.slice(0, 50);
      const convId = await createConversation(
        st.user.uid,
        `${pickText(st.lang, 'محادثة صوتية:', 'Voice Session:')} ${firstLine}`,
        st.activeAssistantId,
        st.langPref,
      );
      for (let i = 0; i < lines.length; i++) {
        const entry = lines[i];
        await appendConversationMessage(
          st.user.uid,
          convId,
          {
            role: entry.speaker === 'user' ? 'user' : 'assistant',
            content: entry.text,
            assistantId: st.activeAssistantId,
          },
          i + 1,
        );
      }
      const conversations = await listConversations(st.user.uid);
      store.setState({ conversations });
      store.showToast(
        pickText(st.lang, 'تم حفظ المحادثة الصوتية في السجل بنجاح.', 'Voice dialogue saved to history!'),
        'success',
      );
    } catch (err) {
      store.showToast(err instanceof Error ? err.message : 'Save transcript failed.', 'error');
    }
  }

  private startQuickDictation(targetInputId = 'zenova-chat-input'): void {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      store.showToast(
        pickText(store.getState().lang, 'الإملاء السريع غير مدعوم في هذا المتصفح — استخدم المحادثة الصوتية المباشرة.', 'Browser dictation unavailable — use Live Voice Studio.'),
        'info',
      );
      return;
    }
    const rec = new SpeechRec();
    rec.lang = store.getState().lang === 'ar' ? 'ar-SA' : 'en-US';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      const input = document.getElementById(targetInputId) as HTMLInputElement | HTMLTextAreaElement | null;
      if (input && transcript) {
        input.value = `${input.value} ${transcript}`.trim();
        if (targetInputId === 'zenova-translate-source') {
          this.translateUi.sourceText = input.value;
        }
        input.focus();
      }
    };
    rec.start();
  }

  private syncWhatsappFormFromDom(): void {
    const nameEl = document.getElementById('wa-recipient-name') as HTMLInputElement | null;
    const phoneEl = document.getElementById('wa-recipient-phone') as HTMLInputElement | null;
    const msgEl = document.getElementById('wa-message-text') as HTMLTextAreaElement | null;
    const appEl = document.getElementById('wa-approved-check') as HTMLInputElement | null;
    if (nameEl) this.waDraftForm.recipientName = nameEl.value;
    if (phoneEl) this.waDraftForm.recipientPhone = phoneEl.value;
    if (msgEl) this.waDraftForm.messageText = msgEl.value;
    if (appEl) this.waDraftForm.approved = appEl.checked;
  }

  private downloadJson(filename: string, data: unknown): void {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
