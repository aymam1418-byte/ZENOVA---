import {
  buildDeveloperWhatsAppUrl,
  DEFAULT_WHATSAPP_GREETING,
  pickText,
  SKILL_CATEGORY_LABELS,
  ZENOVA_LOGO_URL,
} from '../../constants';
import type { AppState } from '../../state/appStore';
import type { SkillCategory } from '../../types';
import { renderUnifiedSelect } from '../components/unifiedSelect';
import { esc, validateEmailAddress } from '../helpers';

export function renderAboutView(state: AppState): string {
  const { lang } = state;
  return `
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div class="zenova-glass zenova-card-3d p-6 md:p-10 space-y-6">
        <div class="flex flex-wrap items-center gap-4">
          <img src="${ZENOVA_LOGO_URL}" alt="ZENOVA" referrerpolicy="no-referrer" class="w-16 h-16 rounded-2xl object-cover shadow-xl border border-indigo-400/40" />
          <div>
            <h2 class="text-3xl font-extrabold font-display zenova-gradient-text">ZENOVA | زينوفا</h2>
            <p class="text-sm font-semibold text-indigo-700 dark:text-indigo-300 font-display">Your Voice. Your Intelligence. Your World.</p>
          </div>
        </div>

        <p class="text-sm sm:text-base leading-relaxed opacity-90">
          ${pickText(
            lang,
            'منصة ZENOVA (زينوفا) هي مساعد شخصي متكامل بالذكاء الاصطناعي صُمم ليجعل التفاعل الصوتي والنصي طبيعيًا وسريعًا ومفيدًا في حياتك اليومية والمهنية، مع دعم اللغة العربية الفصحى واللهجتين اليمنية والسعودية والإنجليزية، وتكامل المهام والملفات وواتساب والواقع الممتد XR.',
            'ZENOVA is a full-featured personal AI assistant platform built for natural real-time voice and text interaction across Arabic (Modern Standard, Yemeni, Saudi) and English, integrating task execution, document analysis, WhatsApp drafting, and Spatial XR.',
          )}
        </p>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="zenova-glass-strong zenova-subcard-3d zenova-hover-lift p-5 space-y-1.5">
            <div class="text-sm font-extrabold text-sky-700 dark:text-sky-400">${pickText(lang, 'محادثة صوتية بشرية', 'Human-like Live Voice')}</div>
            <p class="text-xs zenova-muted leading-relaxed">${pickText(lang, 'مدعومة بـ Gemini Live API مع استماع مستمر ومقاطعة فورية و5 أصوات مخصصة.', 'Powered by Gemini Live API with continuous listening, interruption, and 5 dedicated voices.')}</p>
          </div>
          <div class="zenova-glass-strong zenova-subcard-3d zenova-hover-lift p-5 space-y-1.5">
            <div class="text-sm font-extrabold text-purple-700 dark:text-purple-400">${pickText(lang, 'تنفيذ المهام بوعي وأمان', 'Safe Task Execution')}</div>
            <p class="text-xs zenova-muted leading-relaxed">${pickText(lang, 'تجهيز رسائل واتساب والبريد والمهام وتحليل PDF والصور دون ادّعاء تنفيذ غير مؤكد.', 'Prepares WhatsApp drafts, emails, tasks, and analyzes files without ever faking execution.')}</p>
          </div>
          <div class="zenova-glass-strong zenova-subcard-3d zenova-hover-lift p-5 space-y-1.5">
            <div class="text-sm font-extrabold text-indigo-700 dark:text-indigo-400">${pickText(lang, 'هوية المطور والشفافية', 'Developer Identity')}</div>
            <p class="text-xs zenova-muted leading-relaxed">${pickText(lang, 'تطوير وبرمجة أيمن عبده أمين نصر مع صفحة سيرة ذاتية إلكترونية ولوحة إدارة محمية.', 'Engineered by Ayman Abdo Ameen Nasr with a live digital CV and protected admin panel.')}</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderDeveloperView(state: AppState, isPreview = false): string {
  const { lang, developerProfile, qualifications, certificates, experiences, skills, projects, isAdmin } = state;
  const vis = developerProfile.visibleSections;
  const p = developerProfile;

  const visibleQuals = isPreview || isAdmin ? qualifications : qualifications.filter((q) => q.visible);
  const visibleCerts = isPreview || isAdmin ? certificates : certificates.filter((c) => c.visible);
  const visibleExps = isPreview || isAdmin ? experiences : experiences.filter((e) => e.visible);
  const visibleSkills = isPreview || isAdmin ? skills : skills.filter((s) => s.visible);
  const visibleProjects = isPreview || isAdmin ? projects : projects.filter((pr) => pr.visible);

  const bioText = pickText(lang, p.bioAr, p.bioEn) || p.bioAr || p.bioEn;
  const storyText = pickText(lang, p.storyAr, p.storyEn) || p.storyAr || p.storyEn;
  const interestsText = pickText(lang, p.interestsAr, p.interestsEn) || p.interestsAr || p.interestsEn;
  const visionText = pickText(lang, p.visionAr, p.visionEn) || p.visionAr || p.visionEn;
  const missionText = pickText(lang, p.missionAr, p.missionEn) || p.missionAr || p.missionEn;
  const headline = pickText(lang, p.headlineAr, p.headlineEn) || p.headlineAr || p.headlineEn;

  const waUrl = buildDeveloperWhatsAppUrl(p.whatsappNumber);
  const skillCategories = Object.keys(SKILL_CATEGORY_LABELS) as SkillCategory[];

  return `
    <div class="max-w-5xl mx-auto px-4 py-8 space-y-6">
      ${
        isPreview
          ? `<div class="zenova-subcard-3d p-3.5 bg-amber-500/20 border border-amber-500/45 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center justify-between no-print">
              <span>${pickText(lang, 'وضع المعاينة الحية لصفحة المطور قبل النشر', 'Live Preview Mode for Developer Profile')}</span>
              <button data-nav="admin" class="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition">${pickText(lang, 'العودة للوحة الإدارة', 'Back to Admin')}</button>
            </div>`
          : ''
      }

      <!-- Developer Header / Digital CV Hero -->
      <section class="zenova-glass zenova-card-3d p-6 md:p-10">
        <div class="flex flex-col md:flex-row items-center md:items-start gap-6">
          <div class="shrink-0">
            ${
              p.photoUrl
                ? `<img src="${esc(p.photoUrl)}" alt="${esc(p.fullNameEn)}" referrerpolicy="no-referrer" class="w-36 h-36 rounded-3xl object-cover border-2 border-indigo-400/60 shadow-2xl" />`
                : `<div class="w-36 h-36 rounded-3xl bg-gradient-to-br from-blue-600/25 to-purple-600/25 border-2 border-indigo-400/40 flex flex-col items-center justify-center text-center p-3 shadow-xl">
                    <span class="text-3xl font-extrabold font-display zenova-gradient-text">AA</span>
                    <span class="text-[11px] zenova-muted mt-1">${pickText(lang, 'صورة المطور', 'Developer Photo')}</span>
                  </div>`
            }
          </div>

          <div class="flex-1 text-center md:text-start space-y-2">
            <div class="text-xs font-extrabold text-indigo-700 dark:text-indigo-400 tracking-wide uppercase">
              ${pickText(lang, 'مطور منصة ZENOVA', 'ZENOVA Platform Developer')}
            </div>
            <h1 class="text-2xl sm:text-4xl font-extrabold">${esc(p.fullNameAr)}</h1>
            <div class="text-base sm:text-lg font-semibold zenova-muted font-display">${esc(p.fullNameEn)}</div>
            ${headline ? `<p class="text-sm text-indigo-700 dark:text-indigo-300 font-semibold">${esc(headline)}</p>` : ''}

            <div class="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-3 no-print">
              <button data-action="print-cv" class="zenova-glow-btn px-4 py-2 text-xs font-bold">
                ${pickText(lang, 'عرض / طباعة السيرة الذاتية CV', 'Print / Export Digital CV')}
              </button>
              ${
                p.cvUrl
                  ? `<a href="${esc(p.cvUrl)}" target="_blank" rel="noopener noreferrer" class="zenova-btn-3d px-4 py-2 text-xs font-bold">
                      ${pickText(lang, 'تحميل السيرة الذاتية PDF', 'Download CV PDF')}
                    </a>`
                  : ''
              }
              ${
                isAdmin
                  ? `<button data-nav="admin" class="px-4 py-2 rounded-xl bg-purple-600/15 dark:bg-purple-600/25 border border-purple-500/40 text-purple-800 dark:text-purple-200 text-xs font-bold hover:bg-purple-600/25 transition">
                      ${pickText(lang, 'تعديل من لوحة الإدارة', 'Edit in Admin Panel')}
                    </button>`
                  : ''
              }
            </div>
          </div>
        </div>
      </section>

      <!-- 2. Bio, Story & Interests -->
      ${
        vis.bio && (bioText || storyText || interestsText || isAdmin)
          ? `<section class="zenova-glass zenova-card-3d p-6 space-y-4">
              <h2 class="text-xl font-extrabold border-b border-slate-300/70 dark:border-white/10 pb-2.5">${pickText(lang, 'نبذة تعريفية وقصة المشروع', 'Biography & Project Story')}</h2>
              ${
                bioText
                  ? `<div><div class="text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-1">${pickText(lang, 'السيرة التعريفية', 'Biography')}</div><p class="text-sm leading-relaxed whitespace-pre-line">${esc(bioText)}</p></div>`
                  : ''
              }
              ${
                vis.story && storyText
                  ? `<div><div class="text-xs font-bold text-purple-700 dark:text-purple-400 mb-1">${pickText(lang, 'قصة تأسيس ZENOVA', 'Story Behind ZENOVA')}</div><p class="text-sm leading-relaxed whitespace-pre-line">${esc(storyText)}</p></div>`
                  : ''
              }
              ${
                interestsText
                  ? `<div><div class="text-xs font-bold text-sky-700 dark:text-sky-400 mb-1">${pickText(lang, 'الاهتمامات والخبرات', 'Interests & Focus Areas')}</div><p class="text-sm leading-relaxed whitespace-pre-line">${esc(interestsText)}</p></div>`
                  : ''
              }
              ${
                !bioText && !storyText && !interestsText && isAdmin
                  ? `<div class="text-xs zenova-muted italic">${pickText(lang, 'لم تُضف نبذة تعريفية بعد — يمكنك إدخالها من لوحة إدارة المطور.', 'No biography added yet — edit from ZENOVA Admin Panel.')}</div>`
                  : ''
              }
            </section>`
          : ''
      }

      <!-- 3. Academic Qualifications -->
      ${
        vis.qualifications && (visibleQuals.length > 0 || isAdmin)
          ? `<section class="zenova-glass zenova-card-3d p-6 space-y-4">
              <h2 class="text-xl font-extrabold border-b border-slate-300/70 dark:border-white/10 pb-2.5">${pickText(lang, 'المؤهلات العلمية', 'Academic Qualifications')}</h2>
              ${
                visibleQuals.length === 0
                  ? `<div class="text-xs zenova-muted italic">${pickText(lang, 'لم تُضف مؤهلات علمية بعد.', 'No qualifications added yet.')}</div>`
                  : `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      ${visibleQuals
                        .map(
                          (q) => `
                          <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-2">
                            <div class="flex items-start justify-between gap-2">
                              <div>
                                <div class="text-base font-bold">${esc(q.title)}</div>
                                <div class="text-xs text-indigo-700 dark:text-indigo-300 font-semibold">${esc(q.institution)}${q.major ? ` — ${esc(q.major)}` : ''}</div>
                              </div>
                              ${q.year ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-bold font-mono-num">${esc(q.year)}</span>` : ''}
                            </div>
                            ${q.description ? `<p class="text-xs zenova-muted leading-relaxed">${esc(q.description)}</p>` : ''}
                            ${
                              q.fileUrl
                                ? `<a href="${esc(q.fileUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline">📎 ${esc(q.fileName || pickText(lang, 'عرض الوثيقة', 'View Document'))}</a>`
                                : ''
                            }
                          </div>
                        `,
                        )
                        .join('')}
                    </div>`
              }
            </section>`
          : ''
      }

      <!-- 4. Certificates & Courses Gallery -->
      ${
        vis.certificates && (visibleCerts.length > 0 || isAdmin)
          ? `<section class="zenova-glass zenova-card-3d p-6 space-y-4">
              <h2 class="text-xl font-extrabold border-b border-slate-300/70 dark:border-white/10 pb-2.5">${pickText(lang, 'معرض الشهادات والدورات التدريبية', 'Certificates & Training Courses')}</h2>
              ${
                visibleCerts.length === 0
                  ? `<div class="text-xs zenova-muted italic">${pickText(lang, 'لم تُرفع شهادات بعد.', 'No certificates uploaded yet.')}</div>`
                  : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      ${visibleCerts
                        .map(
                          (c) => `
                          <div class="zenova-glass-strong zenova-subcard-3d overflow-hidden flex flex-col">
                            ${
                              c.fileUrl && c.fileType.startsWith('image/')
                                ? `<img src="${esc(c.fileUrl)}" alt="${esc(c.title)}" referrerpolicy="no-referrer" class="w-full h-40 object-cover border-b border-slate-300/70 dark:border-white/10" />`
                                : ''
                            }
                            <div class="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                              <div>
                                <div class="text-sm font-bold">${esc(c.title)}</div>
                                <div class="text-xs text-purple-700 dark:text-purple-300 font-semibold">${esc(c.issuer)}</div>
                                ${c.issueDate ? `<div class="text-[11px] zenova-muted font-mono-num">${esc(c.issueDate)}</div>` : ''}
                                ${c.description ? `<p class="text-xs zenova-muted mt-2">${esc(c.description)}</p>` : ''}
                              </div>
                              ${
                                c.fileUrl
                                  ? `<a href="${esc(c.fileUrl)}" target="_blank" rel="noopener noreferrer" class="inline-block mt-2 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline">📄 ${esc(c.fileName || pickText(lang, 'فتح الشهادة', 'Open Certificate'))}</a>`
                                  : ''
                              }
                            </div>
                          </div>
                        `,
                        )
                        .join('')}
                    </div>`
              }
            </section>`
          : ''
      }

      <!-- 5. Work Experiences -->
      ${
        vis.experiences && (visibleExps.length > 0 || isAdmin)
          ? `<section class="zenova-glass zenova-card-3d p-6 space-y-4">
              <h2 class="text-xl font-extrabold border-b border-slate-300/70 dark:border-white/10 pb-2.5">${pickText(lang, 'الخبرات العملية', 'Work Experience')}</h2>
              ${
                visibleExps.length === 0
                  ? `<div class="text-xs zenova-muted italic">${pickText(lang, 'لم تُضف خبرات عملية بعد.', 'No work experience added yet.')}</div>`
                  : `<div class="space-y-3">
                      ${visibleExps
                        .map(
                          (e) => `
                          <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-1.5">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                              <div class="text-base font-bold">${esc(e.jobTitle)} — <span class="text-indigo-700 dark:text-indigo-300">${esc(e.organization)}</span></div>
                              ${e.duration ? `<span class="text-xs px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-white/10 font-semibold font-mono-num">${esc(e.duration)}</span>` : ''}
                            </div>
                            ${e.responsibilities ? `<p class="text-xs opacity-85 whitespace-pre-line leading-relaxed">${esc(e.responsibilities)}</p>` : ''}
                            ${e.skillsLearned ? `<div class="text-xs text-sky-700 dark:text-sky-300 pt-1 font-medium">${pickText(lang, 'المهارات المكتسبة:', 'Skills:')} ${esc(e.skillsLearned)}</div>` : ''}
                          </div>
                        `,
                        )
                        .join('')}
                    </div>`
              }
            </section>`
          : ''
      }

      <!-- 6. Technical Skills -->
      ${
        vis.skills && (visibleSkills.length > 0 || isAdmin)
          ? `<section class="zenova-glass zenova-card-3d p-6 space-y-4">
              <h2 class="text-xl font-extrabold border-b border-slate-300/70 dark:border-white/10 pb-2.5">${pickText(lang, 'المهارات التقنية والمهنية', 'Technical & Domain Skills')}</h2>
              ${
                visibleSkills.length === 0
                  ? `<div class="text-xs zenova-muted italic">${pickText(lang, 'لم تُضف مهارات بعد.', 'No skills added yet.')}</div>`
                  : `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      ${skillCategories
                        .map((cat) => {
                          const catSkills = visibleSkills.filter((s) => s.category === cat);
                          if (catSkills.length === 0) return '';
                          return `
                            <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3">
                              <div class="text-sm font-bold text-indigo-700 dark:text-indigo-300">${esc(pickText(lang, SKILL_CATEGORY_LABELS[cat].ar, SKILL_CATEGORY_LABELS[cat].en))}</div>
                              <div class="space-y-2.5">
                                ${catSkills
                                  .map(
                                    (s) => `
                                    <div>
                                      <div class="flex justify-between text-xs mb-1">
                                        <span class="font-semibold">${esc(s.name)}</span>
                                        <span class="zenova-muted font-mono-num">${s.level}%</span>
                                      </div>
                                      <div class="w-full h-2 rounded-full bg-slate-300/80 dark:bg-white/10 overflow-hidden">
                                        <div class="h-full rounded-full" style="width:${s.level}%; background: linear-gradient(90deg, var(--zenova-primary), var(--zenova-secondary))"></div>
                                      </div>
                                    </div>
                                  `,
                                  )
                                  .join('')}
                              </div>
                            </div>
                          `;
                        })
                        .join('')}
                    </div>`
              }
            </section>`
          : ''
      }

      <!-- 7. Projects & Achievements -->
      ${
        vis.projects && (visibleProjects.length > 0 || isAdmin)
          ? `<section class="zenova-glass zenova-card-3d p-6 space-y-4">
              <h2 class="text-xl font-extrabold border-b border-slate-300/70 dark:border-white/10 pb-2.5">${pickText(lang, 'المشاريع والإنجازات', 'Projects & Achievements')}</h2>
              ${
                visibleProjects.length === 0
                  ? `<div class="text-xs zenova-muted italic">${pickText(lang, 'لم تُضف مشاريع بعد.', 'No projects added yet.')}</div>`
                  : `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      ${visibleProjects
                        .map(
                          (pr) => `
                          <div class="zenova-glass-strong zenova-subcard-3d overflow-hidden flex flex-col">
                            ${
                              pr.imageUrl
                                ? `<img src="${esc(pr.imageUrl)}" alt="${esc(pr.title)}" referrerpolicy="no-referrer" class="w-full h-44 object-cover border-b border-slate-300/70 dark:border-white/10" />`
                                : ''
                            }
                            <div class="p-4 space-y-2 flex-1 flex flex-col justify-between">
                              <div>
                                <div class="flex items-center justify-between gap-2">
                                  <h3 class="text-base font-bold">${esc(pr.title)}</h3>
                                  ${pr.completionDate ? `<span class="text-[11px] zenova-muted font-mono-num">${esc(pr.completionDate)}</span>` : ''}
                                </div>
                                ${pr.description ? `<p class="text-xs zenova-muted mt-1.5 leading-relaxed">${esc(pr.description)}</p>` : ''}
                                ${
                                  pr.technologies.length > 0
                                    ? `<div class="flex flex-wrap gap-1.5 mt-2.5">
                                        ${pr.technologies
                                          .map(
                                            (t) =>
                                              `<span class="px-2.5 py-0.5 rounded-full text-[10px] bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold">${esc(t)}</span>`,
                                          )
                                          .join('')}
                                      </div>`
                                    : ''
                                }
                              </div>
                              ${
                                pr.projectUrl
                                  ? `<a href="${esc(pr.projectUrl)}" target="_blank" rel="noopener noreferrer" class="inline-block mt-2 text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline">${pickText(lang, 'استعراض المشروع ↗', 'View Project ↗')}</a>`
                                  : ''
                              }
                            </div>
                          </div>
                        `,
                        )
                        .join('')}
                    </div>`
              }
            </section>`
          : ''
      }

      <!-- 8. Vision & Mission -->
      ${
        vis.vision && (visionText || missionText || isAdmin)
          ? `<section class="zenova-glass zenova-card-3d p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              ${
                visionText || isAdmin
                  ? `<div class="zenova-glass-strong zenova-subcard-3d p-4">
                      <div class="text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-1">${pickText(lang, 'الرؤية', 'Vision')}</div>
                      <p class="text-sm leading-relaxed whitespace-pre-line">${esc(visionText || pickText(lang, 'غير مضافة بعد.', 'Not added yet.'))}</p>
                    </div>`
                  : ''
              }
              ${
                missionText || isAdmin
                  ? `<div class="zenova-glass-strong zenova-subcard-3d p-4">
                      <div class="text-xs font-bold text-purple-700 dark:text-purple-400 mb-1">${pickText(lang, 'الرسالة والأهداف', 'Mission & Goals')}</div>
                      <p class="text-sm leading-relaxed whitespace-pre-line">${esc(missionText || pickText(lang, 'غير مضافة بعد.', 'Not added yet.'))}</p>
                    </div>`
                  : ''
              }
            </section>`
          : ''
      }

      <!-- Official Contact Card -->
      ${
        vis.contact
          ? `<section class="zenova-glass zenova-card-3d p-6 flex flex-wrap items-center justify-between gap-4 no-print">
              <div>
                <div class="text-sm font-extrabold">${pickText(lang, 'التواصل المباشر مع المطور', 'Direct Developer Contact')}</div>
                <div class="text-xs zenova-muted font-mono-num" dir="ltr">${esc(p.whatsappNumber)} · ${esc(p.email)}</div>
              </div>
              <div class="flex flex-wrap gap-2.5">
                <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition">
                  ${pickText(lang, 'تواصل مع مطور المنصة', 'Contact Developer on WhatsApp')}
                </a>
                <a href="mailto:${esc(p.email)}" class="zenova-btn-3d px-4 py-2.5 text-xs font-bold">
                  ${pickText(lang, 'راسل المطور عبر البريد الإلكتروني', 'Email Developer')}
                </a>
              </div>
            </section>`
          : ''
      }
    </div>
  `;
}

export function renderContactView(state: AppState): string {
  const { lang, developerProfile: p } = state;
  const waUrl = buildDeveloperWhatsAppUrl(p.whatsappNumber);
  const emailCheck = validateEmailAddress(p.email);

  return `
    <div class="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div class="zenova-glass zenova-card-3d p-6 md:p-10 space-y-6">
        <div>
          <div class="text-xs font-extrabold text-indigo-700 dark:text-indigo-400 mb-1">${pickText(lang, 'بيانات التواصل الرسمية', 'Official Contact Information')}</div>
          <h2 class="text-3xl font-extrabold">${esc(pickText(lang, p.fullNameAr, p.fullNameEn))}</h2>
          <p class="text-sm zenova-muted">${pickText(lang, 'مطور ومؤسس منصة ZENOVA – زينوفا', 'Developer & Creator of ZENOVA')}</p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="zenova-glass-strong zenova-subcard-3d p-5 space-y-3">
            <div class="text-xs font-bold text-emerald-700 dark:text-emerald-400">${pickText(lang, 'واتساب المطور الرسمي', 'Official Developer WhatsApp')}</div>
            <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" dir="ltr" class="block text-xl font-bold font-mono-num hover:text-emerald-600 dark:hover:text-emerald-300 transition">
              ${esc(p.whatsappNumber)}
            </a>
            <p class="text-xs zenova-muted">
              ${pickText(lang, 'رسالة جاهزة دون إرسال تلقائي قبل موافقتك:', 'Prefilled greeting ready for your review before sending:')}
              <span class="block mt-1 italic opacity-90">"${esc(DEFAULT_WHATSAPP_GREETING)}"</span>
            </p>
            <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition">
              ${pickText(lang, 'تواصل مع مطور المنصة', 'Contact Platform Developer')}
            </a>
          </div>

          <div class="zenova-glass-strong zenova-subcard-3d p-5 space-y-3">
            <div class="text-xs font-bold text-sky-700 dark:text-sky-400">${pickText(lang, 'البريد الإلكتروني الرسمي', 'Official Email Address')}</div>
            <a href="mailto:${esc(p.email)}" dir="ltr" class="block text-lg font-bold font-mono-num hover:text-sky-600 dark:hover:text-sky-300 transition break-all">
              ${esc(p.email)}
            </a>
            ${
              !emailCheck.valid
                ? `<div class="text-xs p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 font-semibold">
                    ${esc(pickText(lang, emailCheck.warningAr || '', emailCheck.warningEn || ''))}
                  </div>`
                : ''
            }
            <a href="mailto:${esc(p.email)}" class="inline-flex items-center justify-center w-full py-3 px-4 zenova-glow-btn text-xs font-bold">
              ${pickText(lang, 'راسل المطور عبر البريد الإلكتروني', 'Email the Developer')}
            </a>
          </div>
        </div>

        ${
          p.linkedinUrl || p.githubUrl || p.websiteUrl
            ? `<div class="flex flex-wrap gap-3 pt-2">
                ${p.linkedinUrl ? `<a href="${esc(p.linkedinUrl)}" target="_blank" rel="noopener noreferrer" class="zenova-btn-3d px-4 py-2 text-xs font-bold">LinkedIn ↗</a>` : ''}
                ${p.githubUrl ? `<a href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer" class="zenova-btn-3d px-4 py-2 text-xs font-bold">GitHub ↗</a>` : ''}
                ${p.websiteUrl ? `<a href="${esc(p.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="zenova-btn-3d px-4 py-2 text-xs font-bold">Website ↗</a>` : ''}
              </div>`
            : ''
        }
      </div>
    </div>
  `;
}

export type AdminTab =
  | 'profile'
  | 'qualifications'
  | 'certificates'
  | 'experiences'
  | 'skills'
  | 'projects'
  | 'contact';

export type AdminEditingTarget = {
  tab: AdminTab;
  id: string;
} | null;

export function renderAdminView(
  state: AppState,
  activeTab: AdminTab,
  editing: AdminEditingTarget = null,
): string {
  const { lang, user, isAdmin, developerProfile: p } = state;

  if (!user) {
    return `
      <div class="max-w-lg mx-auto px-4 py-14">
        <div class="zenova-glass zenova-card-3d p-8 text-center space-y-5">
          <img src="${ZENOVA_LOGO_URL}" alt="ZENOVA" referrerpolicy="no-referrer" class="w-16 h-16 rounded-2xl mx-auto object-cover border border-indigo-400/40" />
          <div class="text-xs font-bold text-indigo-700 dark:text-indigo-400 tracking-widest font-display">ZENOVA ADMIN PANEL</div>
          <h2 class="text-2xl font-extrabold">${pickText(lang, 'لوحة إدارة المطور المحمية', 'Protected Developer Admin Panel')}</h2>
          <p class="text-sm zenova-muted">
            ${pickText(
              lang,
              'الوصول مقصور على مطور المنصة بعد تسجيل الدخول بحساب Google المصرّح له والتحقق من الصلاحيات عبر Firebase.',
              'Access is restricted to the verified platform developer via Firebase Authentication.',
            )}
          </p>
          <button data-action="google-signin" class="w-full zenova-glow-btn text-sm font-bold py-3 px-6">
            ${pickText(lang, 'تسجيل الدخول كـ مطور (Google)', 'Developer Sign In with Google')}
          </button>
        </div>
      </div>
    `;
  }

  if (!isAdmin) {
    return `
      <div class="max-w-lg mx-auto px-4 py-14">
        <div class="zenova-glass zenova-card-3d p-8 text-center space-y-4 border-rose-500/40">
          <div class="text-xs font-bold text-rose-700 dark:text-rose-400 tracking-widest font-display">ZENOVA ADMIN PANEL</div>
          <h2 class="text-2xl font-extrabold text-rose-700 dark:text-rose-300">${pickText(lang, 'غير مصرّح بالوصول الإداري', 'Administrative Access Denied')}</h2>
          <p class="text-sm zenova-muted">
            ${pickText(
              lang,
              `الحساب الحالي (${user.email || 'Unknown'}) لا يمتلك صلاحيات إدارة مطور المنصة.`,
              `The signed-in account (${user.email || 'Unknown'}) does not have developer admin privileges.`,
            )}
          </p>
          <div class="flex gap-2 justify-center">
            <button data-nav="developer" class="zenova-btn-3d px-4 py-2 text-xs font-bold">${pickText(lang, 'عرض صفحة المطور', 'View Public Profile')}</button>
            <button data-action="google-signout" class="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 transition">${pickText(lang, 'تسجيل الخروج', 'Sign Out')}</button>
          </div>
        </div>
      </div>
    `;
  }

  const emailCheck = validateEmailAddress(p.email);
  const tabs: Array<{ id: AdminTab; ar: string; en: string }> = [
    { id: 'profile', ar: 'الهوية والصورة والسيرة', en: 'Profile, Photo & Bio' },
    { id: 'qualifications', ar: 'المؤهلات العلمية', en: 'Qualifications' },
    { id: 'certificates', ar: 'الشهادات والدورات', en: 'Certificates' },
    { id: 'experiences', ar: 'الخبرات العملية', en: 'Experiences' },
    { id: 'skills', ar: 'المهارات', en: 'Skills' },
    { id: 'projects', ar: 'المشاريع', en: 'Projects' },
    { id: 'contact', ar: 'التواصل والظهور', en: 'Contact & Visibility' },
  ];

  let tabContent = '';

  if (activeTab === 'profile') {
    tabContent = `
      <div class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3">
            <div class="text-sm font-bold">${pickText(lang, 'الصورة الشخصية للمطور', 'Developer Profile Photo')}</div>
            ${
              p.photoUrl
                ? `<img src="${esc(p.photoUrl)}" alt="Developer" referrerpolicy="no-referrer" class="w-24 h-24 rounded-2xl object-cover border border-indigo-400/40" />`
                : `<div class="text-xs zenova-muted">${pickText(lang, 'لا توجد صورة مرفوعة بعد.', 'No photo uploaded yet.')}</div>`
            }
            <label class="zenova-glow-btn inline-block px-4 py-2 text-xs font-bold cursor-pointer">
              ${pickText(lang, 'رفع / تغيير الصورة الشخصية', 'Upload / Replace Photo')}
              <input type="file" accept="image/*" data-action="admin-upload-photo" class="hidden" />
            </label>
          </div>

          <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3">
            <div class="text-sm font-bold">${pickText(lang, 'ملف السيرة الذاتية (PDF)', 'Developer CV File (PDF)')}</div>
            ${
              p.cvUrl
                ? `<a href="${esc(p.cvUrl)}" target="_blank" rel="noopener noreferrer" class="block text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline">📄 ${esc(p.cvFileName || 'CV.pdf')}</a>`
                : `<div class="text-xs zenova-muted">${pickText(lang, 'لم يُرفع ملف سيرة ذاتية بعد.', 'No CV PDF uploaded yet.')}</div>`
            }
            <label class="inline-block px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer transition shadow-md">
              ${pickText(lang, 'رفع / تحديث ملف السيرة الذاتية', 'Upload / Update CV PDF')}
              <input type="file" accept="application/pdf" data-action="admin-upload-cv" class="hidden" />
            </label>
          </div>
        </div>

        <form data-form="admin-save-profile" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'رابط الصورة الشخصية (اختياري/مباشر)', 'Photo URL (optional)')}</span>
              <input name="photoUrl" type="url" dir="ltr" value="${esc(p.photoUrl)}" placeholder="https://..." class="zenova-input" />
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'رابط السيرة الذاتية PDF (اختياري/مباشر)', 'CV PDF URL (optional)')}</span>
              <input name="cvUrl" type="url" dir="ltr" value="${esc(p.cvUrl)}" placeholder="https://..." class="zenova-input" />
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'الاسم بالعربية', 'Full Name (Arabic)')}</span>
              <input name="fullNameAr" type="text" required value="${esc(p.fullNameAr)}" class="zenova-input" />
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'الاسم بالإنجليزية', 'Full Name (English)')}</span>
              <input name="fullNameEn" type="text" required value="${esc(p.fullNameEn)}" class="zenova-input" />
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'المسمى المهني (عربي)', 'Headline (Arabic)')}</span>
              <input name="headlineAr" type="text" value="${esc(p.headlineAr)}" class="zenova-input" />
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'المسمى المهني (إنجليزي)', 'Headline (English)')}</span>
              <input name="headlineEn" type="text" value="${esc(p.headlineEn)}" class="zenova-input" />
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'السيرة التعريفية (عربي)', 'Biography (Arabic)')}</span>
              <textarea name="bioAr" rows="4" class="zenova-textarea">${esc(p.bioAr)}</textarea>
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'السيرة التعريفية (إنجليزي)', 'Biography (English)')}</span>
              <textarea name="bioEn" rows="4" class="zenova-textarea">${esc(p.bioEn)}</textarea>
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'قصة تأسيس المشروع (عربي)', 'Project Story (Arabic)')}</span>
              <textarea name="storyAr" rows="3" class="zenova-textarea">${esc(p.storyAr)}</textarea>
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'قصة تأسيس المشروع (إنجليزي)', 'Project Story (English)')}</span>
              <textarea name="storyEn" rows="3" class="zenova-textarea">${esc(p.storyEn)}</textarea>
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'مجال الاهتمامات والخبرات (عربي)', 'Interests (Arabic)')}</span>
              <textarea name="interestsAr" rows="2" class="zenova-textarea">${esc(p.interestsAr)}</textarea>
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'مجال الاهتمامات والخبرات (إنجليزي)', 'Interests (English)')}</span>
              <textarea name="interestsEn" rows="2" class="zenova-textarea">${esc(p.interestsEn)}</textarea>
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'الرؤية (عربي)', 'Vision (Arabic)')}</span>
              <textarea name="visionAr" rows="2" class="zenova-textarea">${esc(p.visionAr)}</textarea>
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'الرؤية (إنجليزي)', 'Vision (English)')}</span>
              <textarea name="visionEn" rows="2" class="zenova-textarea">${esc(p.visionEn)}</textarea>
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'الرسالة والأهداف (عربي)', 'Mission & Goals (Arabic)')}</span>
              <textarea name="missionAr" rows="2" class="zenova-textarea">${esc(p.missionAr)}</textarea>
            </label>
            <label class="text-xs font-bold block">
              <span class="block mb-1.5 zenova-muted">${pickText(lang, 'الرسالة والأهداف (إنجليزي)', 'Mission & Goals (English)')}</span>
              <textarea name="missionEn" rows="2" class="zenova-textarea">${esc(p.missionEn)}</textarea>
            </label>
          </div>
          <button type="submit" class="zenova-glow-btn text-xs font-bold px-6 py-3">
            ${pickText(lang, 'حفظ ونشر البيانات الشخصية', 'Save & Publish Profile')}
          </button>
        </form>
      </div>
    `;
  } else if (activeTab === 'qualifications') {
    const editQual =
      editing?.tab === 'qualifications'
        ? state.qualifications.find((q) => q.id === editing.id) || null
        : null;
    tabContent = `
      <div class="space-y-5">
        <form data-form="admin-save-qualification" class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3 ${editQual ? 'ring-2 ring-amber-400/60' : ''}">
          <input type="hidden" name="id" value="${esc(editQual?.id || '')}" />
          <div class="flex items-center justify-between">
            <div class="text-sm font-bold">${editQual ? pickText(lang, 'تعديل مؤهل علمي', 'Edit Academic Qualification') : pickText(lang, 'إضافة مؤهل علمي جديد', 'Add Academic Qualification')}</div>
            ${editQual ? `<button type="button" data-action="admin-cancel-edit" class="text-xs text-amber-700 dark:text-amber-300 font-semibold hover:underline">${pickText(lang, 'إلغاء التعديل', 'Cancel Edit')}</button>` : ''}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input name="title" type="text" required value="${esc(editQual?.title || '')}" placeholder="${pickText(lang, 'اسم المؤهل (مثال: بكالوريوس)', 'Degree / Qualification')}" class="zenova-input" />
            <input name="institution" type="text" required value="${esc(editQual?.institution || '')}" placeholder="${pickText(lang, 'المؤسسة التعليمية', 'University / Institution')}" class="zenova-input" />
            <input name="major" type="text" value="${esc(editQual?.major || '')}" placeholder="${pickText(lang, 'التخصص', 'Major / Field')}" class="zenova-input" />
            <input name="year" type="text" value="${esc(editQual?.year || '')}" placeholder="${pickText(lang, 'سنة الحصول عليه', 'Graduation Year')}" class="zenova-input font-mono-num" />
          </div>
          <input name="fileUrl" type="url" dir="ltr" value="${esc(editQual?.fileUrl || '')}" placeholder="${pickText(lang, 'رابط الوثيقة المباشر (اختياري)', 'Direct document URL (optional)')}" class="zenova-input zenova-input-sm" />
          <textarea name="description" rows="2" placeholder="${pickText(lang, 'وصف مختصر...', 'Short description...')}" class="zenova-textarea">${esc(editQual?.description || '')}</textarea>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <input name="file" type="file" accept="image/*,application/pdf" class="zenova-file-input sm:w-auto flex-1" />
            <button type="submit" class="zenova-glow-btn px-5 py-2.5 text-xs font-bold shrink-0">
              ${editQual ? pickText(lang, 'حفظ التعديل', 'Save Changes') : pickText(lang, 'إضافة المؤهل', 'Add Qualification')}
            </button>
          </div>
        </form>

        <div class="space-y-2.5">
          ${state.qualifications
            .map(
              (q) => `
              <div class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div class="text-sm font-bold">${esc(q.title)} — ${esc(q.institution)}</div>
                  <div class="text-xs zenova-muted">${esc(q.major)} ${q.year ? `(${esc(q.year)})` : ''} ${q.fileUrl ? '· 📎 File attached' : ''}</div>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button data-action="admin-edit-qual" data-id="${esc(q.id)}" class="px-3 py-1 rounded-xl bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">${pickText(lang, 'تعديل', 'Edit')}</button>
                  <button data-action="admin-toggle-qual" data-id="${esc(q.id)}" class="px-3 py-1 rounded-xl text-xs font-semibold ${q.visible ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-white/10 opacity-75'}">${q.visible ? pickText(lang, 'ظاهر', 'Visible') : pickText(lang, 'مخفي', 'Hidden')}</button>
                  <button data-action="admin-delete-qual" data-id="${esc(q.id)}" data-storage="${esc(q.storagePath || '')}" class="px-3 py-1 rounded-xl bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold">${pickText(lang, 'حذف', 'Delete')}</button>
                </div>
              </div>
            `,
            )
            .join('')}
        </div>
      </div>
    `;
  } else if (activeTab === 'certificates') {
    const editCert =
      editing?.tab === 'certificates'
        ? state.certificates.find((c) => c.id === editing.id) || null
        : null;
    tabContent = `
      <div class="space-y-5">
        <form data-form="admin-save-certificate" class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3 ${editCert ? 'ring-2 ring-amber-400/60' : ''}">
          <input type="hidden" name="id" value="${esc(editCert?.id || '')}" />
          <div class="flex items-center justify-between">
            <div class="text-sm font-bold">${editCert ? pickText(lang, 'تعديل شهادة أو دورة', 'Edit Certificate') : pickText(lang, 'إضافة شهادة أو دورة تدريبية', 'Add Certificate or Training Course')}</div>
            ${editCert ? `<button type="button" data-action="admin-cancel-edit" class="text-xs text-amber-700 dark:text-amber-300 font-semibold hover:underline">${pickText(lang, 'إلغاء التعديل', 'Cancel Edit')}</button>` : ''}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input name="title" type="text" required value="${esc(editCert?.title || '')}" placeholder="${pickText(lang, 'اسم الدورة / الشهادة', 'Course / Certificate Title')}" class="zenova-input" />
            <input name="issuer" type="text" required value="${esc(editCert?.issuer || '')}" placeholder="${pickText(lang, 'الجهة المانحة', 'Issuing Organization')}" class="zenova-input" />
            <input name="issueDate" type="text" value="${esc(editCert?.issueDate || '')}" placeholder="${pickText(lang, 'تاريخ الحصول عليها', 'Issue Date')}" class="zenova-input font-mono-num" />
          </div>
          <input name="fileUrl" type="url" dir="ltr" value="${esc(editCert?.fileUrl || '')}" placeholder="${pickText(lang, 'رابط الشهادة المباشر (اختياري)', 'Direct certificate URL (optional)')}" class="zenova-input zenova-input-sm" />
          <textarea name="description" rows="2" placeholder="${pickText(lang, 'وصف مختصر...', 'Short description...')}" class="zenova-textarea">${esc(editCert?.description || '')}</textarea>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <input name="file" type="file" accept="image/*,application/pdf" class="zenova-file-input sm:w-auto flex-1" />
            <button type="submit" class="zenova-glow-btn px-5 py-2.5 text-xs font-bold shrink-0">
              ${editCert ? pickText(lang, 'حفظ التعديل', 'Save Changes') : pickText(lang, 'رفع وإضافة الشهادة', 'Add Certificate')}
            </button>
          </div>
        </form>

        <div class="space-y-2.5">
          ${state.certificates
            .map(
              (c) => `
              <div class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div class="text-sm font-bold">${esc(c.title)} — ${esc(c.issuer)}</div>
                  <div class="text-xs zenova-muted">${esc(c.issueDate)} ${c.fileUrl ? `· 📎 ${esc(c.fileName || 'File')}` : ''}</div>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button data-action="admin-edit-cert" data-id="${esc(c.id)}" class="px-3 py-1 rounded-xl bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">${pickText(lang, 'تعديل', 'Edit')}</button>
                  <button data-action="admin-toggle-cert" data-id="${esc(c.id)}" class="px-3 py-1 rounded-xl text-xs font-semibold ${c.visible ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-white/10 opacity-75'}">${c.visible ? pickText(lang, 'ظاهر', 'Visible') : pickText(lang, 'مخفي', 'Hidden')}</button>
                  <button data-action="admin-delete-cert" data-id="${esc(c.id)}" data-storage="${esc(c.storagePath || '')}" class="px-3 py-1 rounded-xl bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold">${pickText(lang, 'حذف', 'Delete')}</button>
                </div>
              </div>
            `,
            )
            .join('')}
        </div>
      </div>
    `;
  } else if (activeTab === 'experiences') {
    const editExp =
      editing?.tab === 'experiences'
        ? state.experiences.find((e) => e.id === editing.id) || null
        : null;
    tabContent = `
      <div class="space-y-5">
        <form data-form="admin-save-experience" class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3 ${editExp ? 'ring-2 ring-amber-400/60' : ''}">
          <input type="hidden" name="id" value="${esc(editExp?.id || '')}" />
          <div class="flex items-center justify-between">
            <div class="text-sm font-bold">${editExp ? pickText(lang, 'تعديل خبرة عملية', 'Edit Work Experience') : pickText(lang, 'إضافة خبرة عملية', 'Add Work Experience')}</div>
            ${editExp ? `<button type="button" data-action="admin-cancel-edit" class="text-xs text-amber-700 dark:text-amber-300 font-semibold hover:underline">${pickText(lang, 'إلغاء التعديل', 'Cancel Edit')}</button>` : ''}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input name="jobTitle" type="text" required value="${esc(editExp?.jobTitle || '')}" placeholder="${pickText(lang, 'المسمى الوظيفي', 'Job Title')}" class="zenova-input" />
            <input name="organization" type="text" required value="${esc(editExp?.organization || '')}" placeholder="${pickText(lang, 'جهة العمل', 'Organization')}" class="zenova-input" />
            <input name="duration" type="text" value="${esc(editExp?.duration || '')}" placeholder="${pickText(lang, 'مدة الخبرة (مثال: 2023 - الآن)', 'Duration')}" class="zenova-input font-mono-num" />
          </div>
          <textarea name="responsibilities" rows="2" placeholder="${pickText(lang, 'المهام والمسؤوليات...', 'Responsibilities...')}" class="zenova-textarea">${esc(editExp?.responsibilities || '')}</textarea>
          <input name="skillsLearned" type="text" value="${esc(editExp?.skillsLearned || '')}" placeholder="${pickText(lang, 'المهارات المكتسبة', 'Skills Acquired')}" class="zenova-input" />
          <button type="submit" class="zenova-glow-btn px-5 py-2.5 text-xs font-bold">
            ${editExp ? pickText(lang, 'حفظ التعديل', 'Save Changes') : pickText(lang, 'إضافة الخبرة', 'Add Experience')}
          </button>
        </form>

        <div class="space-y-2.5">
          ${state.experiences
            .map(
              (e) => `
              <div class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div class="text-sm font-bold">${esc(e.jobTitle)} — ${esc(e.organization)}</div>
                  <div class="text-xs zenova-muted font-mono-num">${esc(e.duration)}</div>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button data-action="admin-edit-exp" data-id="${esc(e.id)}" class="px-3 py-1 rounded-xl bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">${pickText(lang, 'تعديل', 'Edit')}</button>
                  <button data-action="admin-toggle-exp" data-id="${esc(e.id)}" class="px-3 py-1 rounded-xl text-xs font-semibold ${e.visible ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-white/10 opacity-75'}">${e.visible ? pickText(lang, 'ظاهر', 'Visible') : pickText(lang, 'مخفي', 'Hidden')}</button>
                  <button data-action="admin-delete-exp" data-id="${esc(e.id)}" class="px-3 py-1 rounded-xl bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold">${pickText(lang, 'حذف', 'Delete')}</button>
                </div>
              </div>
            `,
            )
            .join('')}
        </div>
      </div>
    `;
  } else if (activeTab === 'skills') {
    const editSkill =
      editing?.tab === 'skills'
        ? state.skills.find((s) => s.id === editing.id) || null
        : null;
    tabContent = `
      <div class="space-y-5">
        <form data-form="admin-save-skill" class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3 relative z-20 ${editSkill ? 'ring-2 ring-amber-400/60' : ''}">
          <input type="hidden" name="id" value="${esc(editSkill?.id || '')}" />
          <div class="flex items-center justify-between">
            <div class="text-sm font-bold">${editSkill ? pickText(lang, 'تعديل مهارة تقنية', 'Edit Skill') : pickText(lang, 'إضافة مهارة تقنية', 'Add Technical Skill')}</div>
            ${editSkill ? `<button type="button" data-action="admin-cancel-edit" class="text-xs text-amber-700 dark:text-amber-300 font-semibold hover:underline">${pickText(lang, 'إلغاء التعديل', 'Cancel Edit')}</button>` : ''}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            ${renderUnifiedSelect({
              id: 'admin-skill-category',
              name: 'category',
              value: editSkill?.category || 'ai',
              fullWidth: true,
              ariaLabel: pickText(lang, 'تصنيف المهارة', 'Skill Category'),
              options: (Object.keys(SKILL_CATEGORY_LABELS) as SkillCategory[]).map((cat) => ({
                value: cat,
                label: pickText(lang, SKILL_CATEGORY_LABELS[cat].ar, SKILL_CATEGORY_LABELS[cat].en),
              })),
            })}
            <input name="name" type="text" required value="${esc(editSkill?.name || '')}" placeholder="${pickText(lang, 'اسم المهارة', 'Skill Name')}" class="zenova-input" />
            <input name="level" type="number" min="1" max="100" value="${editSkill?.level ?? 90}" required class="zenova-input font-mono-num" />
          </div>
          <button type="submit" class="zenova-glow-btn px-5 py-2.5 text-xs font-bold">
            ${editSkill ? pickText(lang, 'حفظ التعديل', 'Save Changes') : pickText(lang, 'إضافة المهارة', 'Add Skill')}
          </button>
        </form>

        <div class="space-y-2">
          ${state.skills
            .map(
              (s) => `
              <div class="zenova-glass-strong zenova-subcard-3d p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div class="text-sm font-bold">${esc(s.name)} <span class="text-xs zenova-muted font-mono-num">(${esc(s.category)} · ${s.level}%)</span></div>
                <div class="flex flex-wrap gap-2">
                  <button data-action="admin-edit-skill" data-id="${esc(s.id)}" class="px-3 py-1 rounded-xl bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">${pickText(lang, 'تعديل', 'Edit')}</button>
                  <button data-action="admin-toggle-skill" data-id="${esc(s.id)}" class="px-3 py-1 rounded-xl text-xs font-semibold ${s.visible ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-white/10 opacity-75'}">${s.visible ? pickText(lang, 'ظاهر', 'Visible') : pickText(lang, 'مخفي', 'Hidden')}</button>
                  <button data-action="admin-delete-skill" data-id="${esc(s.id)}" class="px-3 py-1 rounded-xl bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold">${pickText(lang, 'حذف', 'Delete')}</button>
                </div>
              </div>
            `,
            )
            .join('')}
        </div>
      </div>
    `;
  } else if (activeTab === 'projects') {
    const editProj =
      editing?.tab === 'projects'
        ? state.projects.find((pr) => pr.id === editing.id) || null
        : null;
    tabContent = `
      <div class="space-y-5">
        <form data-form="admin-save-project" class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3 ${editProj ? 'ring-2 ring-amber-400/60' : ''}">
          <input type="hidden" name="id" value="${esc(editProj?.id || '')}" />
          <div class="flex items-center justify-between">
            <div class="text-sm font-bold">${editProj ? pickText(lang, 'تعديل مشروع أو إنجاز', 'Edit Project') : pickText(lang, 'إضافة مشروع أو إنجاز', 'Add Project or Achievement')}</div>
            ${editProj ? `<button type="button" data-action="admin-cancel-edit" class="text-xs text-amber-700 dark:text-amber-300 font-semibold hover:underline">${pickText(lang, 'إلغاء التعديل', 'Cancel Edit')}</button>` : ''}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input name="title" type="text" required value="${esc(editProj?.title || '')}" placeholder="${pickText(lang, 'اسم المشروع', 'Project Name')}" class="zenova-input" />
            <input name="completionDate" type="text" value="${esc(editProj?.completionDate || '')}" placeholder="${pickText(lang, 'تاريخ الإنجاز', 'Completion Date')}" class="zenova-input font-mono-num" />
            <input name="projectUrl" type="url" dir="ltr" value="${esc(editProj?.projectUrl || '')}" placeholder="https://..." class="zenova-input" />
            <input name="technologies" type="text" value="${esc(editProj?.technologies.join(', ') || '')}" placeholder="${pickText(lang, 'التقنيات مفصولة بفاصلة (TypeScript, Gemini, Firebase...)', 'Technologies comma-separated')}" class="zenova-input" />
          </div>
          <input name="imageUrl" type="url" dir="ltr" value="${esc(editProj?.imageUrl || '')}" placeholder="${pickText(lang, 'رابط صورة المشروع المباشر (اختياري)', 'Direct image URL (optional)')}" class="zenova-input zenova-input-sm" />
          <textarea name="description" rows="2" placeholder="${pickText(lang, 'وصف المشروع...', 'Project description...')}" class="zenova-textarea">${esc(editProj?.description || '')}</textarea>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <input name="image" type="file" accept="image/*" class="zenova-file-input sm:w-auto flex-1" />
            <button type="submit" class="zenova-glow-btn px-5 py-2.5 text-xs font-bold shrink-0">
              ${editProj ? pickText(lang, 'حفظ التعديل', 'Save Changes') : pickText(lang, 'إضافة المشروع', 'Add Project')}
            </button>
          </div>
        </form>

        <div class="space-y-2.5">
          ${state.projects
            .map(
              (pr) => `
              <div class="zenova-glass-strong zenova-subcard-3d p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div class="text-sm font-bold">${esc(pr.title)}</div>
                  <div class="text-xs zenova-muted">${esc(pr.completionDate)} · ${esc(pr.technologies.join(', '))}</div>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button data-action="admin-edit-project" data-id="${esc(pr.id)}" class="px-3 py-1 rounded-xl bg-indigo-500/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">${pickText(lang, 'تعديل', 'Edit')}</button>
                  <button data-action="admin-toggle-project" data-id="${esc(pr.id)}" class="px-3 py-1 rounded-xl text-xs font-semibold ${pr.visible ? 'bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-white/10 opacity-75'}">${pr.visible ? pickText(lang, 'ظاهر', 'Visible') : pickText(lang, 'مخفي', 'Hidden')}</button>
                  <button data-action="admin-delete-project" data-id="${esc(pr.id)}" data-storage="${esc(pr.storagePath || '')}" class="px-3 py-1 rounded-xl bg-rose-500/15 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold">${pickText(lang, 'حذف', 'Delete')}</button>
                </div>
              </div>
            `,
            )
            .join('')}
        </div>
      </div>
    `;
  } else if (activeTab === 'contact') {
    tabContent = `
      <form data-form="admin-save-contact" class="space-y-5">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label class="text-xs font-bold block">
            <span class="block mb-1.5 zenova-muted">${pickText(lang, 'رقم واتساب المطور', 'Developer WhatsApp Number')}</span>
            <input name="whatsappNumber" type="tel" dir="ltr" value="${esc(p.whatsappNumber)}" class="zenova-input font-mono-num" />
          </label>
          <label class="text-xs font-bold block">
            <span class="block mb-1.5 zenova-muted">${pickText(lang, 'البريد الإلكتروني الرسمي', 'Developer Email')}</span>
            <input name="email" type="text" dir="ltr" value="${esc(p.email)}" class="zenova-input font-mono-num" />
          </label>
          <label class="text-xs font-bold block">
            <span class="block mb-1.5 zenova-muted">LinkedIn URL</span>
            <input name="linkedinUrl" type="url" dir="ltr" value="${esc(p.linkedinUrl)}" class="zenova-input" />
          </label>
          <label class="text-xs font-bold block">
            <span class="block mb-1.5 zenova-muted">GitHub URL</span>
            <input name="githubUrl" type="url" dir="ltr" value="${esc(p.githubUrl)}" class="zenova-input" />
          </label>
          <label class="text-xs font-bold block md:col-span-2">
            <span class="block mb-1.5 zenova-muted">Website URL</span>
            <input name="websiteUrl" type="url" dir="ltr" value="${esc(p.websiteUrl)}" class="zenova-input" />
          </label>
        </div>

        ${
          !emailCheck.valid
            ? `<div class="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs font-semibold">
                ${esc(pickText(lang, emailCheck.warningAr || '', emailCheck.warningEn || ''))}
              </div>`
            : ''
        }

        <div class="zenova-glass-strong zenova-subcard-3d p-4 space-y-3">
          <div class="text-sm font-bold">${pickText(lang, 'إظهار وإخفاء أقسام صفحة المطور', 'Developer Page Section Visibility')}</div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-semibold">
            ${Object.entries(p.visibleSections)
              .map(
                ([key, val]) => `
                <label class="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl zenova-glass">
                  <input type="checkbox" name="vis_${esc(key)}" ${val ? 'checked' : ''} class="accent-indigo-600 w-4 h-4" />
                  <span>${esc(key)}</span>
                </label>
              `,
              )
              .join('')}
          </div>
        </div>

        <button type="submit" class="zenova-glow-btn text-xs font-bold px-6 py-3">
          ${pickText(lang, 'حفظ إعدادات التواصل والظهور', 'Save Contact & Visibility')}
        </button>
      </form>
    `;
  }

  return `
    <div class="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div class="zenova-glass zenova-card-3d p-6 space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-300/70 dark:border-white/10 pb-4">
          <div>
            <div class="text-xs font-bold text-indigo-700 dark:text-indigo-400 tracking-widest font-display">ZENOVA ADMIN PANEL</div>
            <h2 class="text-2xl font-extrabold">${pickText(lang, 'لوحة إدارة مطور المنصة', 'Developer Content Management')}</h2>
            <div class="text-xs zenova-muted font-mono-num">${pickText(lang, 'مسجل كـ:', 'Signed in as:')} ${esc(user.email || '')}</div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button data-action="preview-developer-page" class="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-500/45 text-amber-900 dark:text-amber-200 text-xs font-bold hover:bg-amber-500/30 transition">
              ${pickText(lang, 'معاينة الصفحة قبل النشر', 'Preview Developer Page')}
            </button>
            <button data-action="export-portfolio-backup" class="zenova-btn-3d px-4 py-2 text-xs font-bold">
              ${pickText(lang, 'نسخة احتياطية JSON', 'Backup Portfolio JSON')}
            </button>
            <button data-action="google-signout" class="px-4 py-2 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-500/25 transition">
              ${pickText(lang, 'تسجيل الخروج', 'Sign Out')}
            </button>
          </div>
        </div>

        <!-- Admin Tabs -->
        <div class="flex flex-wrap gap-2">
          ${tabs
            .map(
              (t) => `
              <button data-action="admin-tab" data-tab="${t.id}" class="px-3.5 py-2 text-xs font-bold transition ${
                activeTab === t.id
                  ? 'zenova-glow-btn'
                  : 'zenova-btn-3d opacity-85 hover:opacity-100'
              }">
                ${pickText(lang, t.ar, t.en)}
              </button>
            `,
            )
            .join('')}
        </div>

        <div>${tabContent}</div>
      </div>
    </div>
  `;
}
