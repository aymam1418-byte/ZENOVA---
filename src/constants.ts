import type {
  AssistantConfig,
  DesignModelId,
  DeveloperProfileData,
  LanguageCode,
  SkillCategory,
} from './types';
import zenovaLogoImg from './assets/images/zenova_logo_1796762279066.jpg';
import avatarAdamImg from './assets/images/avatar_adam_1796762279329.jpg';
import avatarLayanImg from './assets/images/avatar_layan_1796762279835.jpg';
import avatarYousefImg from './assets/images/avatar_yousef_1796762279754.jpg';
import avatarNoorImg from './assets/images/avatar_noor_1796762280467.jpg';
import avatarAlexImg from './assets/images/avatar_alex_1796762280434.jpg';

export const ZENOVA_LOGO_URL = zenovaLogoImg;

export const ADMIN_EMAILS = ['aymam1418@gmail.com', 'aimenamee953@gmail.com'];

export const ASSISTANTS: AssistantConfig[] = [
  {
    id: 'adam',
    nameAr: 'آدم',
    nameEn: 'Adam',
    roleAr: 'المساعد التنفيذي الهادئ',
    roleEn: 'Calm Executive Assistant',
    descriptionAr:
      'شخصية ذكورية هادئة واحترافية، مثالية للتخطيط واتخاذ القرارات وصياغة المراسلات الرسمية.',
    descriptionEn:
      'Calm, composed, and professional male persona tailored for structured planning and executive communication.',
    avatar: avatarAdamImg,
    voiceName: 'Charon',
    accentHex: '#3b82f6',
    accentNumber: 0x3b82f6,
    defaultPitch: 0.95,
    defaultSpeed: 1.0,
    traitsAr: ['هادئ', 'احترافي', 'منظم'],
    traitsEn: ['Calm', 'Professional', 'Structured'],
  },
  {
    id: 'layan',
    nameAr: 'ليان',
    nameEn: 'Layan',
    roleAr: 'المساعدة الودودة والذكية',
    roleEn: 'Warm & Intelligent Companion',
    descriptionAr:
      'شخصية أنثوية ودودة وذكية، تجعل المحادثات اليومية وتنظيم المهام أكثر سلاسة ودفئًا.',
    descriptionEn:
      'Warm, empathetic, and bright female persona designed for natural daily dialogue and helpfulness.',
    avatar: avatarLayanImg,
    voiceName: 'Kore',
    accentHex: '#a855f7',
    accentNumber: 0xa855f7,
    defaultPitch: 1.05,
    defaultSpeed: 1.0,
    traitsAr: ['ودودة', 'ذكية', 'متفاعلة'],
    traitsEn: ['Friendly', 'Intelligent', 'Responsive'],
  },
  {
    id: 'yousef',
    nameAr: 'يوسف',
    nameEn: 'Yousef',
    roleAr: 'المحلل العملي والمالي',
    roleEn: 'Analytical & Financial Strategist',
    descriptionAr:
      'شخصية ذكورية عملية وتحليلية، بارعة في المحاسبة، التحليل المالي، تلخيص البيانات، وإدارة الجداول.',
    descriptionEn:
      'Practical and analytical male strategist excelling in accounting, financial review, and data synthesis.',
    avatar: avatarYousefImg,
    voiceName: 'Fenrir',
    accentHex: '#06b6d4',
    accentNumber: 0x06b6d4,
    defaultPitch: 0.98,
    defaultSpeed: 1.05,
    traitsAr: ['تحليلي', 'محاسبي', 'عملي'],
    traitsEn: ['Analytical', 'Financial', 'Practical'],
  },
  {
    id: 'noor',
    nameAr: 'نور',
    nameEn: 'Noor',
    roleAr: 'الرفيقة اللطيفة والإبداعية',
    roleEn: 'Gentle & Creative Helper',
    descriptionAr:
      'شخصية أنثوية لطيفة ومساعدة، تبسّط الأفكار المعقدة وتساعد في التعلم والتلخيص والكتابة الإبداعية.',
    descriptionEn:
      'Gentle and creative female assistant that clarifies complex subjects and supports learning and writing.',
    avatar: avatarNoorImg,
    voiceName: 'Zephyr',
    accentHex: '#8b5cf6',
    accentNumber: 0x8b5cf6,
    defaultPitch: 1.08,
    defaultSpeed: 0.98,
    traitsAr: ['لطيفة', 'مبدعة', 'صبورة'],
    traitsEn: ['Gentle', 'Creative', 'Clear'],
  },
  {
    id: 'alex',
    nameAr: 'أليكس',
    nameEn: 'Alex',
    roleAr: 'الخبير متعدد اللغات',
    roleEn: 'Multilingual Polyglot',
    descriptionAr:
      'شخصية متعددة اللغات تتحدث العربية (الفصحى واللهجات) والإنجليزية بطلاقة، ومخصصة للترجمة الفورية.',
    descriptionEn:
      'Dynamic multilingual persona fluent in Arabic dialects and English, built for instant translation.',
    avatar: avatarAlexImg,
    voiceName: 'Puck',
    accentHex: '#6366f1',
    accentNumber: 0x6366f1,
    defaultPitch: 1.0,
    defaultSpeed: 1.05,
    traitsAr: ['متعدد اللغات', 'ترجمة فورية', 'مرن'],
    traitsEn: ['Multilingual', 'Instant Translation', 'Agile'],
  },
];

export function getAssistantById(id: string): AssistantConfig {
  return ASSISTANTS.find((a) => a.id === id) || ASSISTANTS[0];
}

export const DEFAULT_DEVELOPER_PROFILE: DeveloperProfileData = {
  fullNameAr: 'أيمن عبده أمين نصر',
  fullNameEn: 'Ayman Abdo Ameen Nasr',
  headlineAr: '',
  headlineEn: '',
  bioAr: '',
  bioEn: '',
  storyAr: '',
  storyEn: '',
  interestsAr: '',
  interestsEn: '',
  visionAr: '',
  visionEn: '',
  missionAr: '',
  missionEn: '',
  photoUrl: '',
  photoStoragePath: '',
  cvUrl: '',
  cvFileName: '',
  cvStoragePath: '',
  whatsappNumber: '+966537251418',
  email: 'aimenamee953@gmail.con',
  linkedinUrl: '',
  githubUrl: '',
  websiteUrl: '',
  visibleSections: {
    bio: true,
    story: true,
    qualifications: true,
    certificates: true,
    experiences: true,
    skills: true,
    projects: true,
    vision: true,
    contact: true,
  },
};

export const DEFAULT_WHATSAPP_GREETING =
  'أهلًا وسهلًا في ZENOVA – زينوفا، كيف نخدمك ونساعدك؟ أود التواصل مع مطور المنصة أيمن عبده أمين نصر.';

export function buildDeveloperWhatsAppUrl(phone: string, customText?: string): string {
  const digits = phone.replace(/[^\d]/g, '') || '966537251418';
  const text = customText ?? DEFAULT_WHATSAPP_GREETING;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const SKILL_CATEGORY_LABELS: Record<SkillCategory, { ar: string; en: string }> = {
  ai: { ar: 'الذكاء الاصطناعي', en: 'Artificial Intelligence' },
  apps: { ar: 'تطوير التطبيقات', en: 'App Development' },
  web: { ar: 'تصميم المواقع', en: 'Web Design & UI/UX' },
  accounting: { ar: 'المحاسبة والأنظمة المالية', en: 'Accounting & Financial Systems' },
  data: { ar: 'تحليل البيانات', en: 'Data Analysis' },
  tools: { ar: 'الأدوات والمنصات التقنية', en: 'Technical Tools & Platforms' },
};

export function pickText(lang: LanguageCode, ar: string, en: string): string {
  return lang === 'ar' ? ar : en;
}

export interface AppearancePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  tickerBgStart: string;
  tickerBgEnd: string;
}

export const APPEARANCE_PRESETS: AppearancePreset[] = [
  {
    id: 'zenova-electric',
    nameAr: 'زينوفا الكلاسيكي (أزرق وبنفسجي)',
    nameEn: 'ZENOVA Classic (Blue & Purple)',
    primaryColor: '#2563eb',
    secondaryColor: '#7c3aed',
    accentColor: '#38bdf8',
    tickerBgStart: '#071236',
    tickerBgEnd: '#3b1464',
  },
  {
    id: 'cobalt-cyan',
    nameAr: 'أزرق كهربائي وسماوي',
    nameEn: 'Electric Cobalt & Cyan',
    primaryColor: '#1d4ed8',
    secondaryColor: '#0284c7',
    accentColor: '#22d3ee',
    tickerBgStart: '#06163a',
    tickerBgEnd: '#0c3b66',
  },
  {
    id: 'royal-violet',
    nameAr: 'بنفسجي ملكي ونيلي',
    nameEn: 'Royal Violet & Indigo',
    primaryColor: '#4f46e5',
    secondaryColor: '#9333ea',
    accentColor: '#c084fc',
    tickerBgStart: '#120d38',
    tickerBgEnd: '#4a146b',
  },
  {
    id: 'emerald-tech',
    nameAr: 'زمردي وتقني حديث',
    nameEn: 'Modern Emerald Tech',
    primaryColor: '#0d9488',
    secondaryColor: '#2563eb',
    accentColor: '#34d399',
    tickerBgStart: '#06202a',
    tickerBgEnd: '#0f2b57',
  },
  {
    id: 'midnight-gold',
    nameAr: 'أزرق داكن وذهبي فاخر',
    nameEn: 'Midnight Navy & Gold',
    primaryColor: '#1e40af',
    secondaryColor: '#b45309',
    accentColor: '#fbbf24',
    tickerBgStart: '#09112b',
    tickerBgEnd: '#3a2208',
  },
];

export interface DesignModelOption {
  id: DesignModelId;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  badgeAr: string;
  badgeEn: string;
}

export const DESIGN_MODELS: DesignModelOption[] = [
  {
    id: 'glass-3d',
    nameAr: 'زجاج ثلاثي الأبعاد',
    nameEn: 'Spatial 3D Glass',
    descAr: 'طبقات زجاجية مصقولة بعمق ثلاثي الأبعاد وإضاءة حواف ناعمة.',
    descEn: 'Frosted layered glass with specular top rims and soft spatial elevation.',
    badgeAr: 'افتراضي فاخر',
    badgeEn: 'Signature',
  },
  {
    id: 'neo-luxe',
    nameAr: 'نيو لوكس المنحوت',
    nameEn: 'Neo-Luxe Sculpted',
    descAr: 'بطاقات بارزة بحواف محفورة وظلال تنفيذية عميقة ولمسات حريرية.',
    descEn: 'Tactile sculpted panels with crisp bevel depth and executive contrast.',
    badgeAr: 'فخم وبارز',
    badgeEn: 'Sculpted 3D',
  },
  {
    id: 'aurora-depth',
    nameAr: 'أورورا الطيفي العميق',
    nameEn: 'Aurora Luminous Depth',
    descAr: 'هالة طيفية متدرجة وحدود مضيئة تمنح الواجهة حيوية مستقبلية.',
    descEn: 'Atmospheric aurora gradients with luminous dual-tone perimeter glow.',
    badgeAr: 'إضاءة طيفية',
    badgeEn: 'Luminous',
  },
  {
    id: 'architect-minimal',
    nameAr: 'المعماري الهندسي الدقيق',
    nameEn: 'Precision Architect',
    descAr: 'أسطح نظيفة وحواف دقيقة وتباين هندسي مريح للتركيز الطويل.',
    descEn: 'Refined architectural surfaces with crisp geometry and calm clarity.',
    badgeAr: 'تركيز عالٍ',
    badgeEn: 'Precision',
  },
];

export const DEFAULT_APPEARANCE = {
  theme: 'dark' as const,
  designModel: 'glass-3d' as DesignModelId,
  presetId: 'zenova-electric',
  primaryColor: '#2563eb',
  secondaryColor: '#7c3aed',
  accentColor: '#38bdf8',
  tickerBgStart: '#071236',
  tickerBgEnd: '#3b1464',
  tickerEnabled: true,
  tickerSpeed: 'normal' as const,
  tickerDevName: 'أيمن عبده أمين نصر | Ayman Abdo Ameen Nasr',
  tickerEmail: 'aimenamee953@gmail.con',
  tickerWhatsapp: '+966537251418',
  tickerTaglineAr: 'زينوفا — مساعدك الذكي الشخصي بالصوت والنص والترجمة وإدارة المهام',
  tickerTaglineEn: 'ZENOVA — Your Voice. Your Intelligence. Your World.',
};
