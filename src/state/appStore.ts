import type { User } from 'firebase/auth';
import { DEFAULT_APPEARANCE, DEFAULT_DEVELOPER_PROFILE } from '../constants';
import type {
  AppearanceSettings,
  AssistantId,
  CertificateItem,
  ChatMessageRecord,
  ConversationSummary,
  DesignModelId,
  DeveloperProfileData,
  ExperienceItem,
  LanguageCode,
  LanguagePreference,
  NavView,
  PendingToolAction,
  ProjectItem,
  QualificationItem,
  SkillItem,
  ThemeMode,
  UserFileItem,
  UserTaskItem,
  VoiceState,
  WhatsappDraftItem,
} from '../types';

export interface AppState {
  lang: LanguageCode;
  langPref: LanguagePreference;
  theme: ThemeMode;
  appearance: AppearanceSettings;
  appearanceDraft: AppearanceSettings;
  appearancePreviewActive: boolean;
  activeView: NavView;
  mobileMenuOpen: boolean;
  xrInteractiveMode: boolean;

  authReady: boolean;
  user: User | null;
  isAdmin: boolean;

  activeAssistantId: AssistantId;
  voiceSpeed: number;
  voicePitch: number;
  voiceState: VoiceState;
  audioLevel: number;
  liveInputBuffer: string;
  liveOutputBuffer: string;
  liveHistory: Array<{ speaker: 'user' | 'assistant'; text: string }>;

  enableSearchGrounding: boolean;
  conversations: ConversationSummary[];
  activeConversationId: string | null;
  chatMessages: ChatMessageRecord[];
  chatBusy: boolean;
  pendingActions: PendingToolAction[];

  tasks: UserTaskItem[];
  files: UserFileItem[];
  whatsappDrafts: WhatsappDraftItem[];

  memoryConsent: boolean;
  saveHistory: boolean;
  memories: string[];

  developerProfile: DeveloperProfileData;
  qualifications: QualificationItem[];
  certificates: CertificateItem[];
  experiences: ExperienceItem[];
  skills: SkillItem[];
  projects: ProjectItem[];
  portfolioLoaded: boolean;
  adminPreviewMode: boolean;

  whatsappCloudConfigured: boolean;
  hasGeminiKey: boolean;
  toast: { text: string; tone: 'info' | 'success' | 'error' } | null;
}

const LOCAL_PREFS_KEY = 'zenova_local_prefs_v1';
const LOCAL_APPEARANCE_KEY = 'zenova_appearance_v1';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return `rgba(37, 99, 235, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function loadLocalPrefs(): Partial<{
  lang: LanguageCode;
  langPref: LanguagePreference;
  theme: ThemeMode;
  activeAssistantId: AssistantId;
  voiceSpeed: number;
  voicePitch: number;
}> {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const VALID_DESIGN_MODELS: DesignModelId[] = [
  'glass-3d',
  'neo-luxe',
  'aurora-depth',
  'architect-minimal',
];

function loadLocalAppearance(fallbackTheme?: ThemeMode): AppearanceSettings {
  try {
    const raw = localStorage.getItem(LOCAL_APPEARANCE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_APPEARANCE,
        theme: fallbackTheme || DEFAULT_APPEARANCE.theme,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    const designModel =
      parsed.designModel && VALID_DESIGN_MODELS.includes(parsed.designModel)
        ? parsed.designModel
        : DEFAULT_APPEARANCE.designModel;
    return {
      ...DEFAULT_APPEARANCE,
      ...parsed,
      designModel,
      theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : fallbackTheme || DEFAULT_APPEARANCE.theme,
    };
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

const savedLocal = loadLocalPrefs();
const savedAppearance = loadLocalAppearance(savedLocal.theme);

export const initialState: AppState = {
  lang: savedLocal.lang || 'ar',
  langPref: savedLocal.langPref || 'auto',
  theme: savedAppearance.theme,
  appearance: savedAppearance,
  appearanceDraft: { ...savedAppearance },
  appearancePreviewActive: false,
  activeView: 'home',
  mobileMenuOpen: false,
  xrInteractiveMode: false,

  authReady: false,
  user: null,
  isAdmin: false,

  activeAssistantId: savedLocal.activeAssistantId || 'adam',
  voiceSpeed: savedLocal.voiceSpeed ?? 1.0,
  voicePitch: savedLocal.voicePitch ?? 1.0,
  voiceState: 'idle',
  audioLevel: 0,
  liveInputBuffer: '',
  liveOutputBuffer: '',
  liveHistory: [],

  enableSearchGrounding: true,
  conversations: [],
  activeConversationId: null,
  chatMessages: [],
  chatBusy: false,
  pendingActions: [],

  tasks: [],
  files: [],
  whatsappDrafts: [],

  memoryConsent: true,
  saveHistory: true,
  memories: [],

  developerProfile: { ...DEFAULT_DEVELOPER_PROFILE },
  qualifications: [],
  certificates: [],
  experiences: [],
  skills: [],
  projects: [],
  portfolioLoaded: false,
  adminPreviewMode: false,

  whatsappCloudConfigured: false,
  hasGeminiKey: true,
  toast: null,
};

type Listener = (state: AppState) => void;

class AppStore {
  private state: AppState = initialState;
  private listeners = new Set<Listener>();
  private toastTimeout: number | null = null;

  constructor() {
    if (typeof document !== 'undefined') {
      this.syncDocumentAttributes();
    }
  }

  getState(): AppState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setState(patch: Partial<AppState> | ((prev: AppState) => Partial<AppState>)): void {
    const partial = typeof patch === 'function' ? patch(this.state) : patch;
    let next: AppState = { ...this.state, ...partial };
    if (partial.theme && !partial.appearance) {
      next = {
        ...next,
        appearance: { ...next.appearance, theme: partial.theme },
        appearanceDraft: { ...next.appearanceDraft, theme: partial.theme },
      };
    } else if (partial.appearance && !partial.theme) {
      next = {
        ...next,
        theme: partial.appearance.theme,
      };
    }
    this.state = next;
    this.syncDocumentAttributes();
    this.persistLocalPrefs();
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  updateAppearanceDraftSilent(patch: Partial<AppearanceSettings>): void {
    this.state = {
      ...this.state,
      appearanceDraft: {
        ...this.state.appearanceDraft,
        ...patch,
      },
    };
    if (this.state.appearancePreviewActive) {
      this.syncDocumentAttributes();
    }
  }

  saveAppearance(nextAppearance: AppearanceSettings): void {
    const clean: AppearanceSettings = {
      ...DEFAULT_APPEARANCE,
      ...nextAppearance,
    };
    this.persistAppearance(clean);
    this.setState({
      theme: clean.theme,
      appearance: clean,
      appearanceDraft: { ...clean },
      appearancePreviewActive: false,
    });
  }

  resetAppearance(): void {
    const fresh: AppearanceSettings = { ...DEFAULT_APPEARANCE };
    this.persistAppearance(fresh);
    this.setState({
      theme: fresh.theme,
      appearance: fresh,
      appearanceDraft: { ...fresh },
      appearancePreviewActive: false,
    });
  }

  showToast(text: string, tone: 'info' | 'success' | 'error' = 'info'): void {
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.setState({ toast: { text, tone } });
    this.toastTimeout = window.setTimeout(() => {
      this.setState({ toast: null });
    }, 4500);
  }

  getEffectiveAppearance(): AppearanceSettings {
    return this.state.appearancePreviewActive
      ? this.state.appearanceDraft
      : this.state.appearance;
  }

  private syncDocumentAttributes(): void {
    const html = document.documentElement;
    const effective = this.getEffectiveAppearance();
    const effectiveTheme = effective.theme;

    html.lang = this.state.lang;
    html.dir = this.state.lang === 'ar' ? 'rtl' : 'ltr';
    html.classList.toggle('dark', effectiveTheme === 'dark');
    html.classList.toggle('light', effectiveTheme === 'light');
    html.dataset.design = effective.designModel || DEFAULT_APPEARANCE.designModel;
    document.body.classList.toggle('xr-interactive-mode', this.state.xrInteractiveMode);

    const s = html.style;
    s.setProperty('--zenova-primary', effective.primaryColor);
    s.setProperty('--zenova-secondary', effective.secondaryColor);
    s.setProperty('--zenova-accent', effective.accentColor);
    s.setProperty('--zenova-primary-glow', hexToRgba(effective.primaryColor, 0.45));
    s.setProperty('--zenova-focus-ring', hexToRgba(effective.primaryColor, 0.24));
    s.setProperty('--zenova-ticker-start', effective.tickerBgStart);
    s.setProperty('--zenova-ticker-end', effective.tickerBgEnd);
    const duration =
      effective.tickerSpeed === 'slow'
        ? '52s'
        : effective.tickerSpeed === 'fast'
          ? '20s'
          : '34s';
    s.setProperty('--zenova-ticker-duration', duration);
  }

  private persistAppearance(app: AppearanceSettings): void {
    try {
      localStorage.setItem(LOCAL_APPEARANCE_KEY, JSON.stringify(app));
    } catch {
      // ignore storage errors
    }
  }

  private persistLocalPrefs(): void {
    try {
      localStorage.setItem(
        LOCAL_PREFS_KEY,
        JSON.stringify({
          lang: this.state.lang,
          langPref: this.state.langPref,
          theme: this.state.theme,
          activeAssistantId: this.state.activeAssistantId,
          voiceSpeed: this.state.voiceSpeed,
          voicePitch: this.state.voicePitch,
        }),
      );
      this.persistAppearance(this.state.appearance);
    } catch {
      // ignore storage errors
    }
  }
}

export const store = new AppStore();
