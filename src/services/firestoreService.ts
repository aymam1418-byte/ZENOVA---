import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { DEFAULT_DEVELOPER_PROFILE } from '../constants';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  storage,
} from '../firebase';
import type {
  AssistantId,
  CertificateItem,
  ChatMessageRecord,
  ConversationSummary,
  DeveloperProfileData,
  ExperienceItem,
  ProjectItem,
  QualificationItem,
  SkillItem,
  UserFileItem,
  UserPreferences,
  UserTaskItem,
  WhatsappDraftItem,
} from '../types';

function toMillis(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val) {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Authentication required.');
  }
  return uid;
}

// ==========================================
// Firebase Storage Helper
// ==========================================

export async function uploadFileToStorage(
  folder: string,
  file: File,
): Promise<{ url: string; storagePath: string }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, file, {
    contentType: file.type || 'application/octet-stream',
  });
  const url = await getDownloadURL(storageRef);
  return { url, storagePath };
}

export async function deleteStorageFile(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    console.warn('Storage delete warning:', err);
  }
}

// ==========================================
// Developer Portfolio (Public Read / Admin Write)
// ==========================================

export async function loadDeveloperProfile(): Promise<DeveloperProfileData> {
  const path = 'developerProfile/main';
  try {
    const snap = await getDoc(doc(db, 'developerProfile', 'main'));
    if (!snap.exists()) {
      return { ...DEFAULT_DEVELOPER_PROFILE };
    }
    const data = snap.data();
    return {
      ...DEFAULT_DEVELOPER_PROFILE,
      fullNameAr: data.fullNameAr ?? DEFAULT_DEVELOPER_PROFILE.fullNameAr,
      fullNameEn: data.fullNameEn ?? DEFAULT_DEVELOPER_PROFILE.fullNameEn,
      headlineAr: data.headlineAr ?? '',
      headlineEn: data.headlineEn ?? '',
      bioAr: data.bioAr ?? '',
      bioEn: data.bioEn ?? '',
      storyAr: data.storyAr ?? '',
      storyEn: data.storyEn ?? '',
      interestsAr: data.interestsAr ?? '',
      interestsEn: data.interestsEn ?? '',
      visionAr: data.visionAr ?? '',
      visionEn: data.visionEn ?? '',
      missionAr: data.missionAr ?? '',
      missionEn: data.missionEn ?? '',
      photoUrl: data.photoUrl ?? '',
      photoStoragePath: data.photoStoragePath ?? '',
      cvUrl: data.cvUrl ?? '',
      cvFileName: data.cvFileName ?? '',
      cvStoragePath: data.cvStoragePath ?? '',
      whatsappNumber:
        data.whatsappNumber ?? DEFAULT_DEVELOPER_PROFILE.whatsappNumber,
      email: data.email ?? DEFAULT_DEVELOPER_PROFILE.email,
      linkedinUrl: data.linkedinUrl ?? '',
      githubUrl: data.githubUrl ?? '',
      websiteUrl: data.websiteUrl ?? '',
      visibleSections: {
        ...DEFAULT_DEVELOPER_PROFILE.visibleSections,
        ...(data.visibleSections ?? {}),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveDeveloperProfile(
  profile: DeveloperProfileData,
): Promise<void> {
  const uid = requireUid();
  const path = 'developerProfile/main';
  try {
    await setDoc(doc(db, 'developerProfile', 'main'), {
      fullNameAr: profile.fullNameAr.trim().slice(0, 120) || 'أيمن عبده أمين نصر',
      fullNameEn: profile.fullNameEn.trim().slice(0, 120) || 'Ayman Abdo Ameen Nasr',
      headlineAr: profile.headlineAr.slice(0, 200),
      headlineEn: profile.headlineEn.slice(0, 200),
      bioAr: profile.bioAr.slice(0, 4000),
      bioEn: profile.bioEn.slice(0, 4000),
      storyAr: profile.storyAr.slice(0, 4000),
      storyEn: profile.storyEn.slice(0, 4000),
      interestsAr: profile.interestsAr.slice(0, 2000),
      interestsEn: profile.interestsEn.slice(0, 2000),
      visionAr: profile.visionAr.slice(0, 2500),
      visionEn: profile.visionEn.slice(0, 2500),
      missionAr: profile.missionAr.slice(0, 2500),
      missionEn: profile.missionEn.slice(0, 2500),
      photoUrl: profile.photoUrl.slice(0, 2000),
      photoStoragePath: profile.photoStoragePath.slice(0, 500),
      cvUrl: profile.cvUrl.slice(0, 2000),
      cvFileName: profile.cvFileName.slice(0, 250),
      cvStoragePath: profile.cvStoragePath.slice(0, 500),
      whatsappNumber: profile.whatsappNumber.slice(0, 32),
      email: profile.email.slice(0, 160),
      linkedinUrl: profile.linkedinUrl.slice(0, 500),
      githubUrl: profile.githubUrl.slice(0, 500),
      websiteUrl: profile.websiteUrl.slice(0, 500),
      visibleSections: profile.visibleSections,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function listPortfolioCollection<T>(
  collectionName: string,
  includeHidden: boolean,
): Promise<T[]> {
  try {
    const colRef = collection(db, collectionName);
    const q = includeHidden
      ? query(colRef, limit(100))
      : query(colRef, where('visible', '==', true), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Record<string, unknown>),
    })) as unknown as Array<T & { order?: number }>;
    return items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function loadPortfolioBundle(includeHidden: boolean) {
  const [
    profile,
    qualifications,
    certificates,
    experiences,
    skills,
    projects,
  ] = await Promise.all([
    loadDeveloperProfile(),
    listPortfolioCollection<QualificationItem>('developerQualifications', includeHidden),
    listPortfolioCollection<CertificateItem>('developerCertificates', includeHidden),
    listPortfolioCollection<ExperienceItem>('developerExperiences', includeHidden),
    listPortfolioCollection<SkillItem>('developerSkills', includeHidden),
    listPortfolioCollection<ProjectItem>('developerProjects', includeHidden),
  ]);
  return {
    profile,
    qualifications,
    certificates,
    experiences,
    skills,
    projects,
  };
}

export async function saveQualification(
  item: Omit<QualificationItem, 'id'> & { id?: string },
): Promise<string> {
  const uid = requireUid();
  const colName = 'developerQualifications';
  const payload = {
    title: item.title.trim().slice(0, 180),
    institution: item.institution.trim().slice(0, 180),
    major: item.major.slice(0, 180),
    year: item.year.slice(0, 32),
    description: item.description.slice(0, 1500),
    fileUrl: item.fileUrl.slice(0, 2000),
    fileName: item.fileName.slice(0, 250),
    fileType: item.fileType.slice(0, 80),
    storagePath: item.storagePath.slice(0, 500),
    visible: Boolean(item.visible),
    order: Number(item.order ?? 0),
  };
  try {
    if (item.id) {
      await updateDoc(doc(db, colName, item.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return item.id;
    }
    const created = await addDoc(collection(db, colName), {
      ...payload,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(
      error,
      item.id ? OperationType.UPDATE : OperationType.CREATE,
      colName,
    );
  }
}

export async function deleteQualification(id: string): Promise<void> {
  const colName = 'developerQualifications';
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function saveCertificate(
  item: Omit<CertificateItem, 'id'> & { id?: string },
): Promise<string> {
  const uid = requireUid();
  const colName = 'developerCertificates';
  const payload = {
    title: item.title.trim().slice(0, 180),
    issuer: item.issuer.trim().slice(0, 180),
    issueDate: item.issueDate.slice(0, 64),
    description: item.description.slice(0, 1500),
    fileUrl: item.fileUrl.slice(0, 2000),
    fileName: item.fileName.slice(0, 250),
    fileType: item.fileType.slice(0, 80),
    storagePath: item.storagePath.slice(0, 500),
    visible: Boolean(item.visible),
    order: Number(item.order ?? 0),
  };
  try {
    if (item.id) {
      await updateDoc(doc(db, colName, item.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return item.id;
    }
    const created = await addDoc(collection(db, colName), {
      ...payload,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(
      error,
      item.id ? OperationType.UPDATE : OperationType.CREATE,
      colName,
    );
  }
}

export async function deleteCertificate(id: string): Promise<void> {
  const colName = 'developerCertificates';
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function saveExperience(
  item: Omit<ExperienceItem, 'id'> & { id?: string },
): Promise<string> {
  const uid = requireUid();
  const colName = 'developerExperiences';
  const payload = {
    jobTitle: item.jobTitle.trim().slice(0, 180),
    organization: item.organization.trim().slice(0, 180),
    duration: item.duration.slice(0, 120),
    responsibilities: item.responsibilities.slice(0, 2500),
    skillsLearned: item.skillsLearned.slice(0, 1000),
    visible: Boolean(item.visible),
    order: Number(item.order ?? 0),
  };
  try {
    if (item.id) {
      await updateDoc(doc(db, colName, item.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return item.id;
    }
    const created = await addDoc(collection(db, colName), {
      ...payload,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(
      error,
      item.id ? OperationType.UPDATE : OperationType.CREATE,
      colName,
    );
  }
}

export async function deleteExperience(id: string): Promise<void> {
  const colName = 'developerExperiences';
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function saveSkill(
  item: Omit<SkillItem, 'id'> & { id?: string },
): Promise<string> {
  const uid = requireUid();
  const colName = 'developerSkills';
  const payload = {
    category: item.category,
    name: item.name.trim().slice(0, 120),
    level: Math.min(100, Math.max(1, Number(item.level || 80))),
    visible: Boolean(item.visible),
    order: Number(item.order ?? 0),
  };
  try {
    if (item.id) {
      await updateDoc(doc(db, colName, item.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return item.id;
    }
    const created = await addDoc(collection(db, colName), {
      ...payload,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(
      error,
      item.id ? OperationType.UPDATE : OperationType.CREATE,
      colName,
    );
  }
}

export async function deleteSkill(id: string): Promise<void> {
  const colName = 'developerSkills';
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function saveProject(
  item: Omit<ProjectItem, 'id'> & { id?: string },
): Promise<string> {
  const uid = requireUid();
  const colName = 'developerProjects';
  const technologies = (item.technologies ?? [])
    .map((t) => t.trim().slice(0, 48))
    .filter(Boolean)
    .slice(0, 12);
  const payload = {
    title: item.title.trim().slice(0, 180),
    description: item.description.slice(0, 2500),
    imageUrl: item.imageUrl.slice(0, 2000),
    storagePath: item.storagePath.slice(0, 500),
    projectUrl: item.projectUrl.slice(0, 500),
    technologies,
    completionDate: item.completionDate.slice(0, 64),
    visible: Boolean(item.visible),
    order: Number(item.order ?? 0),
  };
  try {
    if (item.id) {
      await updateDoc(doc(db, colName, item.id), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return item.id;
    }
    const created = await addDoc(collection(db, colName), {
      ...payload,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(
      error,
      item.id ? OperationType.UPDATE : OperationType.CREATE,
      colName,
    );
  }
}

export async function deleteProject(id: string): Promise<void> {
  const colName = 'developerProjects';
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

// ==========================================
// User Workspace: Preferences, Memory, History, Tasks, Files, WhatsApp
// ==========================================

export async function loadUserPreferences(
  uid: string,
): Promise<UserPreferences | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      language: d.language ?? 'auto',
      theme: d.theme ?? 'dark',
      preferredAssistantId: d.preferredAssistantId ?? 'adam',
      voiceSpeed: Number(d.voiceSpeed ?? 1.0),
      voicePitch: Number(d.voicePitch ?? 1.0),
      memoryConsent: Boolean(d.memoryConsent ?? true),
      saveHistory: Boolean(d.saveHistory ?? true),
      memories: Array.isArray(d.memories) ? d.memories : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPreferences(
  uid: string,
  prefs: UserPreferences,
): Promise<void> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const sanitizedMemories = prefs.memories
    .map((m) => m.trim().slice(0, 300))
    .filter(Boolean)
    .slice(0, 30);
  try {
    const existingSnap = await getDoc(docRef);
    const payload = {
      language: prefs.language,
      theme: prefs.theme,
      preferredAssistantId: prefs.preferredAssistantId,
      voiceSpeed: Math.min(2.0, Math.max(0.5, prefs.voiceSpeed)),
      voicePitch: Math.min(2.0, Math.max(0.5, prefs.voicePitch)),
      memoryConsent: Boolean(prefs.memoryConsent),
      saveHistory: Boolean(prefs.saveHistory),
      memories: sanitizedMemories,
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      await updateDoc(docRef, payload);
    } else {
      await setDoc(docRef, {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listConversations(
  uid: string,
): Promise<ConversationSummary[]> {
  const path = `users/${uid}/conversations`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          title: data.title,
          assistantId: (data.assistantId || 'adam') as AssistantId,
          language: data.language,
          preview: data.preview,
          messageCount: Number(data.messageCount || 0),
          updatedAtMs: toMillis(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createConversation(
  uid: string,
  title: string,
  assistantId: AssistantId,
  language: string,
): Promise<string> {
  const path = `users/${uid}/conversations`;
  try {
    const created = await addDoc(collection(db, path), {
      ownerId: uid,
      title: title.trim().slice(0, 180) || 'محادثة جديدة',
      assistantId,
      language: language.slice(0, 16),
      preview: '',
      messageCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameConversation(
  uid: string,
  convId: string,
  title: string,
): Promise<void> {
  const path = `users/${uid}/conversations/${convId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/conversations`, convId), {
      title: title.trim().slice(0, 180),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteConversation(
  uid: string,
  convId: string,
): Promise<void> {
  const path = `users/${uid}/conversations/${convId}`;
  try {
    const msgSnap = await getDocs(
      query(
        collection(db, `${path}/messages`),
        where('ownerId', '==', uid),
        limit(200),
      ),
    );
    await Promise.all(msgSnap.docs.map((m) => deleteDoc(m.ref)));
    await deleteDoc(doc(db, `users/${uid}/conversations`, convId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listConversationMessages(
  uid: string,
  convId: string,
): Promise<ChatMessageRecord[]> {
  const path = `users/${uid}/conversations/${convId}/messages`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          role: data.role,
          content: data.content,
          assistantId: data.assistantId,
          attachmentNames: data.attachmentNames,
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function appendConversationMessage(
  uid: string,
  convId: string,
  msg: {
    role: 'user' | 'assistant' | 'system';
    content: string;
    assistantId?: AssistantId;
    attachmentNames?: string[];
    actionType?: string;
  },
  nextMessageCount: number,
): Promise<void> {
  const msgCol = `users/${uid}/conversations/${convId}/messages`;
  try {
    await addDoc(collection(db, msgCol), {
      ownerId: uid,
      role: msg.role,
      content: msg.content.slice(0, 12000),
      ...(msg.assistantId ? { assistantId: msg.assistantId } : {}),
      ...(msg.attachmentNames && msg.attachmentNames.length > 0
        ? {
            attachmentNames: msg.attachmentNames
              .slice(0, 5)
              .map((n) => n.slice(0, 200)),
          }
        : {}),
      ...(msg.actionType ? { actionType: msg.actionType.slice(0, 64) } : {}),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, `users/${uid}/conversations`, convId), {
      assistantId: msg.assistantId || 'adam',
      preview: msg.content.slice(0, 280),
      messageCount: nextMessageCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, msgCol);
  }
}

export async function listUserTasks(uid: string): Promise<UserTaskItem[]> {
  const path = `users/${uid}/tasks`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          title: data.title,
          notes: data.notes,
          category: data.category,
          dueDate: data.dueDate,
          completed: Boolean(data.completed),
          updatedAtMs: toMillis(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserTask(
  uid: string,
  task: Omit<UserTaskItem, 'id' | 'ownerId' | 'updatedAtMs'>,
): Promise<string> {
  const path = `users/${uid}/tasks`;
  try {
    const created = await addDoc(collection(db, path), {
      ownerId: uid,
      title: task.title.trim().slice(0, 200),
      notes: (task.notes || '').slice(0, 2000),
      category: task.category,
      dueDate: (task.dueDate || '').slice(0, 64),
      completed: Boolean(task.completed),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleUserTask(
  uid: string,
  taskId: string,
  completed: boolean,
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/tasks`, taskId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserTask(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/tasks`, taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listUserFiles(uid: string): Promise<UserFileItem[]> {
  const path = `users/${uid}/files`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          name: data.name,
          mimeType: data.mimeType,
          sizeBytes: Number(data.sizeBytes || 0),
          summary: data.summary,
          storageUrl: data.storageUrl,
          storagePath: data.storagePath,
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserFileRecord(
  uid: string,
  record: Omit<UserFileItem, 'id' | 'ownerId' | 'createdAtMs'>,
): Promise<string> {
  const path = `users/${uid}/files`;
  try {
    const created = await addDoc(collection(db, path), {
      ownerId: uid,
      name: record.name.slice(0, 250),
      mimeType: record.mimeType.slice(0, 120),
      sizeBytes: Math.min(52428800, Math.max(0, record.sizeBytes)),
      summary: (record.summary || '').slice(0, 6000),
      ...(record.storageUrl ? { storageUrl: record.storageUrl.slice(0, 2000) } : {}),
      ...(record.storagePath ? { storagePath: record.storagePath.slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserFileRecord(
  uid: string,
  fileId: string,
  storagePath?: string,
): Promise<void> {
  const path = `users/${uid}/files/${fileId}`;
  try {
    await deleteStorageFile(storagePath);
    await deleteDoc(doc(db, `users/${uid}/files`, fileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listWhatsappDrafts(
  uid: string,
): Promise<WhatsappDraftItem[]> {
  const path = `users/${uid}/whatsappDrafts`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          recipientName: data.recipientName,
          recipientPhone: data.recipientPhone,
          messageText: data.messageText,
          status: data.status,
          updatedAtMs: toMillis(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createWhatsappDraft(
  uid: string,
  draft: {
    recipientName?: string;
    recipientPhone?: string;
    messageText: string;
    status: 'draft' | 'opened_wa' | 'sent_cloud_api';
  },
): Promise<string> {
  const path = `users/${uid}/whatsappDrafts`;
  try {
    const created = await addDoc(collection(db, path), {
      ownerId: uid,
      recipientName: (draft.recipientName || '').slice(0, 120),
      recipientPhone: (draft.recipientPhone || '').slice(0, 32),
      messageText: draft.messageText.trim().slice(0, 4000),
      status: draft.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return created.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWhatsappDraftStatus(
  uid: string,
  draftId: string,
  status: 'draft' | 'opened_wa' | 'sent_cloud_api',
): Promise<void> {
  const path = `users/${uid}/whatsappDrafts/${draftId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/whatsappDrafts`, draftId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWhatsappDraft(
  uid: string,
  draftId: string,
): Promise<void> {
  const path = `users/${uid}/whatsappDrafts/${draftId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/whatsappDrafts`, draftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
