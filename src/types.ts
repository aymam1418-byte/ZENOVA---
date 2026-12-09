export type LanguageCode = 'ar' | 'en';
export type LanguagePreference = 'ar' | 'en' | 'auto';
export type ThemeMode = 'dark' | 'light';
export type DesignModelId = 'glass-3d' | 'neo-luxe' | 'aurora-depth' | 'architect-minimal';
export type AssistantId = 'adam' | 'layan' | 'yousef' | 'noor' | 'alex';
export type VoiceState = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking';
export type TickerSpeed = 'slow' | 'normal' | 'fast';

export interface AppearanceSettings {
  theme: ThemeMode;
  designModel: DesignModelId;
  presetId: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  tickerBgStart: string;
  tickerBgEnd: string;
  tickerEnabled: boolean;
  tickerSpeed: TickerSpeed;
  tickerDevName: string;
  tickerEmail: string;
  tickerWhatsapp: string;
  tickerTaglineAr: string;
  tickerTaglineEn: string;
}

export type NavView =
  | 'home'
  | 'chat'
  | 'voice'
  | 'translate'
  | 'assistants'
  | 'history'
  | 'files'
  | 'whatsapp'
  | 'settings'
  | 'about'
  | 'developer'
  | 'contact'
  | 'login'
  | 'admin';

export interface AssistantConfig {
  id: AssistantId;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  avatar: string;
  voiceName: string;
  accentHex: string;
  accentNumber: number;
  defaultPitch: number;
  defaultSpeed: number;
  traitsAr: string[];
  traitsEn: string[];
}

export interface ChatAttachment {
  name: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
  previewUrl?: string;
}

export interface GroundingSource {
  uri: string;
  title?: string;
}

export interface PendingToolAction {
  id: string;
  name: 'create_task' | 'prepare_whatsapp' | 'prepare_email';
  args: Record<string, string>;
  executed?: boolean;
}

export interface ChatMessageRecord {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  assistantId?: AssistantId;
  attachmentNames?: string[];
  sources?: GroundingSource[];
  toolActions?: PendingToolAction[];
  createdAtMs: number;
}

export interface ConversationSummary {
  id: string;
  ownerId: string;
  title: string;
  assistantId: AssistantId;
  language?: string;
  preview?: string;
  messageCount: number;
  updatedAtMs: number;
}

export interface UserTaskItem {
  id: string;
  ownerId: string;
  title: string;
  notes?: string;
  category: 'task' | 'schedule' | 'accounting' | 'whatsapp' | 'email';
  dueDate?: string;
  completed: boolean;
  updatedAtMs: number;
}

export interface UserFileItem {
  id: string;
  ownerId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  summary?: string;
  storageUrl?: string;
  storagePath?: string;
  createdAtMs: number;
}

export interface WhatsappDraftItem {
  id: string;
  ownerId: string;
  recipientName?: string;
  recipientPhone?: string;
  messageText: string;
  status: 'draft' | 'opened_wa' | 'sent_cloud_api';
  updatedAtMs: number;
}

export interface UserPreferences {
  language: LanguagePreference;
  theme: ThemeMode;
  preferredAssistantId: AssistantId;
  voiceSpeed: number;
  voicePitch: number;
  memoryConsent: boolean;
  saveHistory: boolean;
  memories: string[];
}

export interface DeveloperSectionVisibility {
  bio: boolean;
  story: boolean;
  qualifications: boolean;
  certificates: boolean;
  experiences: boolean;
  skills: boolean;
  projects: boolean;
  vision: boolean;
  contact: boolean;
}

export interface DeveloperProfileData {
  fullNameAr: string;
  fullNameEn: string;
  headlineAr: string;
  headlineEn: string;
  bioAr: string;
  bioEn: string;
  storyAr: string;
  storyEn: string;
  interestsAr: string;
  interestsEn: string;
  visionAr: string;
  visionEn: string;
  missionAr: string;
  missionEn: string;
  photoUrl: string;
  photoStoragePath: string;
  cvUrl: string;
  cvFileName: string;
  cvStoragePath: string;
  whatsappNumber: string;
  email: string;
  linkedinUrl: string;
  githubUrl: string;
  websiteUrl: string;
  visibleSections: DeveloperSectionVisibility;
}

export interface QualificationItem {
  id: string;
  title: string;
  institution: string;
  major: string;
  year: string;
  description: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  storagePath: string;
  visible: boolean;
  order: number;
}

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  description: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  storagePath: string;
  visible: boolean;
  order: number;
}

export interface ExperienceItem {
  id: string;
  jobTitle: string;
  organization: string;
  duration: string;
  responsibilities: string;
  skillsLearned: string;
  visible: boolean;
  order: number;
}

export type SkillCategory = 'ai' | 'apps' | 'web' | 'accounting' | 'data' | 'tools';

export interface SkillItem {
  id: string;
  category: SkillCategory;
  name: string;
  level: number;
  visible: boolean;
  order: number;
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  storagePath: string;
  projectUrl: string;
  technologies: string[];
  completionDate: string;
  visible: boolean;
  order: number;
}
