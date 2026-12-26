import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  SimulationRunRecord,
  SimulationSessionRecord,
} from '../simulation/types';
import type {
  ActivityItem,
  AssessmentAttempt,
  CourseProgress,
  DiagnosticAttempt,
  ForgeProjectState,
  InstrumentProgress,
  LearnerProfile,
  LearningNote,
  PortfolioProject,
  SkillProgress,
  TutorConversation,
} from '../types/skillverse';
import {
  db,
  handleFirestoreError,
  OperationType,
  sanitizeFirestoreId,
} from './firebase';

export type SyncState = 'local-only' | 'syncing' | 'synced' | 'error';

export interface CloudWorkspaceData {
  profile: LearnerProfile | null;
  progress: Record<string, SkillProgress>;
  courseProgress: Record<string, CourseProgress>;
  simulationSessions: SimulationSessionRecord[];
  simulationRuns: SimulationRunRecord[];
  assessments: AssessmentAttempt[];
  diagnostics: DiagnosticAttempt[];
  conversations: TutorConversation[];
  notes: LearningNote[];
  projects: PortfolioProject[];
  forgeStates: Record<string, ForgeProjectState>;
  instrumentProgress: Record<string, InstrumentProgress>;
  activities: ActivityItem[];
}

function clampStr(v: unknown, max: number): string {
  return String(v ?? '').slice(0, max);
}

function clampStrArr(v: unknown, maxItems: number, maxLen = 80): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => clampStr(x, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function isoFromField(v: unknown): string {
  if (v instanceof Timestamp) return v.toDate().toISOString();
  if (typeof v === 'string') return v;
  return new Date().toISOString();
}

export async function saveProfileToCloud(
  uid: string,
  profile: LearnerProfile,
  email?: string | null
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const existing = await getDoc(ref);
    const payload = {
      uid,
      name: clampStr(profile.name.trim() || 'Learner', 120),
      ...(email || '' ? { email: clampStr(email, 200) } : {}),
      discipline: clampStr(profile.discipline, 120),
      role: profile.role,
      level: profile.level,
      knownSkills: clampStrArr(profile.knownSkills, 40),
      targetSkills: clampStrArr(profile.targetSkills, 40),
      interests: clampStrArr(profile.interests, 40),
      languageCode: clampStr(profile.languageCode || 'en-IN', 16),
      languageLabel: clampStr(profile.languageLabel || 'English (India)', 64),
      textLanguageCode: clampStr(profile.textLanguageCode || profile.languageCode || 'en-IN', 16),
      audioLanguageCode: clampStr(profile.audioLanguageCode || profile.languageCode || 'en-IN', 16),
      ...(profile.preferredVoice ? { preferredVoice: clampStr(profile.preferredVoice, 64) } : {}),
      preferredPlaybackRate: Math.min(2, Math.max(0.5, Number(profile.preferredPlaybackRate) || 1)),
      educationBackground: clampStr(profile.educationBackground || '', 240),
      softwareExperience: clampStrArr(profile.softwareExperience, 40),
      objectives: clampStrArr(profile.objectives, 10, 40),
      devices: clampStrArr(profile.devices, 20),
      budgetPreference: profile.budgetPreference === 'mixed' ? 'mixed' : 'free-only',
      learningPreferences: clampStrArr(profile.learningPreferences, 10, 40),
      dailyMinutes: Math.min(600, Math.max(5, Math.round(Number(profile.dailyMinutes) || 30))),
      labAccess: profile.labAccess,
      availableResources: clampStrArr(profile.availableResources, 30),
      explanationLevel: profile.explanationLevel || 'balanced',
      reducedMotion: Boolean(profile.reducedMotion),
      textSize: profile.textSize === 'large' ? 'large' : 'normal',
      notificationsEnabled: profile.notificationsEnabled !== false,
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveSkillProgressToCloud(uid: string, entry: SkillProgress): Promise<void> {
  const skillId = sanitizeFirestoreId(entry.skillId);
  const path = `users/${uid}/skillProgress/${skillId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'skillProgress', skillId), {
      ownerId: uid,
      skillId,
      completedStages: clampStrArr(entry.completedStages, 12, 32),
      ...(typeof entry.assessmentScore === 'number'
        ? { assessmentScore: Math.min(100, Math.max(0, entry.assessmentScore)) }
        : {}),
      ...(entry.reflectionNote ? { reflectionNote: clampStr(entry.reflectionNote, 4000) } : {}),
      projectSubmitted: Boolean(entry.projectSubmitted),
      ...(entry.projectNote ? { projectNote: clampStr(entry.projectNote, 4000) } : {}),
      completed: Boolean(entry.completed),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCourseProgressToCloud(uid: string, entry: CourseProgress): Promise<void> {
  const courseId = sanitizeFirestoreId(entry.courseId);
  const path = `users/${uid}/courseProgress/${courseId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'courseProgress', courseId), {
      ownerId: uid,
      courseId,
      entryMode: entry.entryMode,
      completedStageIds: clampStrArr(entry.completedStageIds, 20, 48),
      skippedStageIds: clampStrArr(entry.skippedStageIds, 20, 48),
      currentStageId: clampStr(entry.currentStageId, 64),
      ...(typeof entry.diagnosticPassed === 'boolean'
        ? { diagnosticPassed: entry.diagnosticPassed }
        : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveSimulationSessionToCloud(
  uid: string,
  session: SimulationSessionRecord
): Promise<void> {
  const sessionId = sanitizeFirestoreId(session.id);
  const path = `users/${uid}/simulationSessions/${sessionId}`;
  const ref = doc(db, 'users', uid, 'simulationSessions', sessionId);
  try {
    const existing = await getDoc(ref);
    const base = {
      ownerId: uid,
      sessionId,
      labId: session.labId,
      title: clampStr(session.title || 'Saved Session', 160),
      challengeId: clampStr(session.challengeId || '', 128),
      status: session.status,
      simTime: Math.min(100000, Math.max(0, Number(session.simTime) || 0)),
      elapsedSeconds: Math.min(1000000, Math.max(0, Math.round(Number(session.elapsedSeconds) || 0))),
      summary: clampStr(session.summary || '', 400),
      stateSnapshot: session.stateSnapshot || {},
      eventLog: (session.eventLog || []).slice(-80).map((e) => ({
        id: clampStr(e.id, 64),
        atSimTime: Number(e.atSimTime) || 0,
        wallTime: clampStr(e.wallTime, 40),
        kind: clampStr(e.kind, 24),
        message: clampStr(e.message, 220),
      })),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      const { ownerId: _o, sessionId: _s, labId: _l, ...updatable } = base;
      await updateDoc(ref, updatable);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteSimulationSessionFromCloud(
  uid: string,
  sessionIdRaw: string
): Promise<void> {
  const sessionId = sanitizeFirestoreId(sessionIdRaw);
  const path = `users/${uid}/simulationSessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'simulationSessions', sessionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveSimulationRunToCloud(
  uid: string,
  run: SimulationRunRecord
): Promise<void> {
  const runId = sanitizeFirestoreId(run.id);
  const path = `users/${uid}/simulationRuns/${runId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'simulationRuns', runId), {
      ownerId: uid,
      runId,
      labId: run.labId,
      challengeId: clampStr(run.challengeId, 128),
      challengeTitle: clampStr(run.challengeTitle, 160),
      difficulty: run.difficulty,
      status: run.status,
      passed: Boolean(run.passed),
      score: Math.min(100, Math.max(0, Number(run.score) || 0)),
      errorsCount: Math.min(1000, Math.max(0, Math.round(Number(run.errorsCount) || 0))),
      timeSpentSeconds: Math.min(1000000, Math.max(0, Math.round(Number(run.timeSpentSeconds) || 0))),
      metricsSummary: clampStr(run.metricsSummary, 400),
      summary: clampStr(run.summary, 400),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveAssessmentRecordToCloud(
  uid: string,
  record: {
    id: string;
    kind: 'assessment' | 'diagnostic';
    skillId: string;
    skillTitle: string;
    score: number;
    correctCount: number;
    totalCount: number;
    passed?: boolean;
    weakTopics?: string[];
  }
): Promise<void> {
  const recordId = sanitizeFirestoreId(record.id);
  const path = `users/${uid}/assessments/${recordId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'assessments', recordId), {
      ownerId: uid,
      recordId,
      kind: record.kind,
      skillId: clampStr(record.skillId, 128),
      skillTitle: clampStr(record.skillTitle, 160),
      score: Math.min(100, Math.max(0, Number(record.score) || 0)),
      correctCount: Math.max(0, Math.round(Number(record.correctCount) || 0)),
      totalCount: Math.max(1, Math.round(Number(record.totalCount) || 1)),
      ...(typeof record.passed === 'boolean' ? { passed: record.passed } : {}),
      weakTopics: clampStrArr(record.weakTopics, 20, 80),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveNoteToCloud(uid: string, note: LearningNote): Promise<void> {
  const noteId = sanitizeFirestoreId(note.id);
  const path = `users/${uid}/notes/${noteId}`;
  const ref = doc(db, 'users', uid, 'notes', noteId);
  try {
    const existing = await getDoc(ref);
    const body = {
      ownerId: uid,
      noteId,
      title: clampStr(note.title || 'Note', 160),
      content: clampStr(note.content, 8000),
      ...(note.courseId ? { courseId: clampStr(note.courseId, 128) } : {}),
      ...(note.courseTitle ? { courseTitle: clampStr(note.courseTitle, 160) } : {}),
      source: note.source === 'tutor-export' ? 'tutor-export' : 'manual',
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      const { ownerId: _o, noteId: _n, ...updatable } = body;
      await updateDoc(ref, updatable);
    } else {
      await setDoc(ref, { ...body, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteNoteFromCloud(uid: string, noteIdRaw: string): Promise<void> {
  const noteId = sanitizeFirestoreId(noteIdRaw);
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveProjectToCloud(uid: string, project: PortfolioProject): Promise<void> {
  const projectId = sanitizeFirestoreId(project.id);
  const path = `users/${uid}/projects/${projectId}`;
  const ref = doc(db, 'users', uid, 'projects', projectId);
  try {
    const existing = await getDoc(ref);
    // Intentionally omit base64 imageDataUrl so docs remain compact and fast
    const body = {
      ownerId: uid,
      projectId,
      title: clampStr(project.title || 'Project', 180),
      world: project.world,
      description: clampStr(project.description || '', 2000),
      artifactType: clampStr(project.artifactType, 64),
      verificationType: project.verificationType,
      ...(project.status ? { status: project.status } : {}),
      ...(project.metricsSummary ? { metricsSummary: clampStr(project.metricsSummary, 400) } : {}),
      ...(project.challengeName ? { challengeName: clampStr(project.challengeName, 160) } : {}),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      const { ownerId: _o, projectId: _p, ...updatable } = body;
      await updateDoc(ref, updatable);
    } else {
      await setDoc(ref, { ...body, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteProjectFromCloud(uid: string, projectIdRaw: string): Promise<void> {
  const projectId = sanitizeFirestoreId(projectIdRaw);
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'projects', projectId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveConversationToCloud(
  uid: string,
  conv: TutorConversation
): Promise<void> {
  const convId = sanitizeFirestoreId(conv.id);
  const path = `users/${uid}/conversations/${convId}`;
  const ref = doc(db, 'users', uid, 'conversations', convId);
  try {
    const existing = await getDoc(ref);
    const body = {
      ownerId: uid,
      convId,
      title: clampStr(conv.title || 'Tutor Conversation', 160),
      ...(conv.courseId ? { courseId: clampStr(conv.courseId, 128) } : {}),
      ...(conv.courseTitle ? { courseTitle: clampStr(conv.courseTitle, 160) } : {}),
      ...(conv.lessonTitle ? { lessonTitle: clampStr(conv.lessonTitle, 160) } : {}),
      ...(conv.stage ? { stage: clampStr(conv.stage, 64) } : {}),
      textLanguageCode: clampStr(conv.textLanguageCode || 'en-IN', 16),
      audioLanguageCode: clampStr(conv.audioLanguageCode || 'en-IN', 16),
      messages: (conv.messages || []).slice(-60).map((m) => ({
        id: clampStr(m.id, 64),
        role: m.role,
        content: clampStr(m.content, 4000),
        textLanguageCode: clampStr(m.textLanguageCode || 'en-IN', 16),
        timestamp: clampStr(m.timestamp, 40),
        ...(m.mode ? { mode: clampStr(m.mode, 40) } : {}),
      })),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      const { ownerId: _o, convId: _c, ...updatable } = body;
      await updateDoc(ref, updatable);
    } else {
      await setDoc(ref, { ...body, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveForgeStateToCloud(
  uid: string,
  state: ForgeProjectState
): Promise<void> {
  const projectId = sanitizeFirestoreId(state.projectId);
  const path = `users/${uid}/forgeStates/${projectId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'forgeStates', projectId), {
      ownerId: uid,
      projectId,
      selectedSolutionId: clampStr(state.selectedSolutionId, 128),
      completedChecklistIds: clampStrArr(state.completedChecklistIds, 40, 80),
      prototypeNotes: clampStr(state.prototypeNotes, 8000),
      decisions: (state.decisions || []).slice(0, 40),
      failures: (state.failures || []).slice(0, 40),
      status: state.status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveInstrumentProgressToCloud(
  uid: string,
  state: InstrumentProgress
): Promise<void> {
  const instrumentId = sanitizeFirestoreId(state.instrumentId);
  const path = `users/${uid}/instrumentProgress/${instrumentId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'instrumentProgress', instrumentId), {
      ownerId: uid,
      instrumentId,
      inspectedPartIds: clampStrArr(state.inspectedPartIds, 30, 80),
      completedStepIndices: (state.completedStepIndices || []).slice(0, 30),
      ...(typeof state.knowledgeScore === 'number'
        ? { knowledgeScore: Math.min(100, Math.max(0, state.knowledgeScore)) }
        : {}),
      passed: Boolean(state.passed),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveActivityToCloud(uid: string, item: ActivityItem): Promise<void> {
  const activityId = sanitizeFirestoreId(item.id);
  const path = `users/${uid}/activities/${activityId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'activities', activityId), {
      ownerId: uid,
      activityId,
      title: clampStr(item.title, 240),
      type: item.type,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

async function fetchOwnedSubcollection(uid: string, sub: string, maxDocs = 60) {
  const path = `users/${uid}/${sub}`;
  try {
    const q = query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(maxDocs));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function loadAllCloudData(uid: string): Promise<CloudWorkspaceData> {
  const profilePath = `users/${uid}`;
  let profile: LearnerProfile | null = null;
  try {
    const pSnap = await getDoc(doc(db, 'users', uid));
    if (pSnap.exists()) {
      const d = pSnap.data();
      profile = {
        name: String(d.name || 'Learner'),
        discipline: String(d.discipline || 'Mechanical Engineering'),
        role: d.role || 'Student',
        level: d.level || 'Beginner',
        knownSkills: Array.isArray(d.knownSkills) ? d.knownSkills : [],
        targetSkills: Array.isArray(d.targetSkills) ? d.targetSkills : [],
        interests: Array.isArray(d.interests) ? d.interests : [],
        languageCode: d.languageCode || 'en-IN',
        languageLabel: d.languageLabel || 'English (India)',
        textLanguageCode: d.textLanguageCode || d.languageCode || 'en-IN',
        audioLanguageCode: d.audioLanguageCode || d.languageCode || 'en-IN',
        preferredVoice: d.preferredVoice,
        preferredPlaybackRate: d.preferredPlaybackRate || 1,
        educationBackground: d.educationBackground || '',
        softwareExperience: Array.isArray(d.softwareExperience) ? d.softwareExperience : [],
        objectives: Array.isArray(d.objectives) ? d.objectives : [],
        devices: Array.isArray(d.devices) ? d.devices : [],
        budgetPreference: d.budgetPreference || 'free-only',
        learningPreferences: Array.isArray(d.learningPreferences) ? d.learningPreferences : [],
        dailyMinutes: Number(d.dailyMinutes) || 30,
        labAccess: d.labAccess || 'No Physical Lab Access',
        availableResources: Array.isArray(d.availableResources) ? d.availableResources : [],
        explanationLevel: d.explanationLevel || 'balanced',
        reducedMotion: Boolean(d.reducedMotion),
        textSize: d.textSize || 'normal',
        notificationsEnabled: d.notificationsEnabled !== false,
        createdAt: isoFromField(d.createdAt),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, profilePath);
  }

  const [
    skillDocs,
    courseDocs,
    sessionDocs,
    runDocs,
    assessDocs,
    convDocs,
    noteDocs,
    projectDocs,
    forgeDocs,
    instDocs,
    actDocs,
  ] = await Promise.all([
    fetchOwnedSubcollection(uid, 'skillProgress', 60),
    fetchOwnedSubcollection(uid, 'courseProgress', 60),
    fetchOwnedSubcollection(uid, 'simulationSessions', 40),
    fetchOwnedSubcollection(uid, 'simulationRuns', 60),
    fetchOwnedSubcollection(uid, 'assessments', 60),
    fetchOwnedSubcollection(uid, 'conversations', 40),
    fetchOwnedSubcollection(uid, 'notes', 80),
    fetchOwnedSubcollection(uid, 'projects', 50),
    fetchOwnedSubcollection(uid, 'forgeStates', 20),
    fetchOwnedSubcollection(uid, 'instrumentProgress', 30),
    fetchOwnedSubcollection(uid, 'activities', 50),
  ]);

  const progress: Record<string, SkillProgress> = {};
  for (const d of skillDocs as Array<Record<string, unknown>>) {
    const id = String(d.skillId || d.id);
    progress[id] = {
      skillId: id,
      completedStages: (d.completedStages as SkillProgress['completedStages']) || [],
      assessmentScore: typeof d.assessmentScore === 'number' ? d.assessmentScore : undefined,
      reflectionNote: typeof d.reflectionNote === 'string' ? d.reflectionNote : undefined,
      projectSubmitted: Boolean(d.projectSubmitted),
      projectNote: typeof d.projectNote === 'string' ? d.projectNote : undefined,
      completed: Boolean(d.completed),
      lastUpdated: isoFromField(d.updatedAt),
    };
  }

  const courseProgress: Record<string, CourseProgress> = {};
  for (const d of courseDocs as Array<Record<string, unknown>>) {
    const id = String(d.courseId || d.id);
    courseProgress[id] = {
      courseId: id,
      entryMode: (d.entryMode as CourseProgress['entryMode']) || 'zero',
      completedStageIds: (d.completedStageIds as CourseProgress['completedStageIds']) || [],
      skippedStageIds: (d.skippedStageIds as CourseProgress['skippedStageIds']) || [],
      currentStageId: (d.currentStageId as CourseProgress['currentStageId']) || 'foundations',
      diagnosticPassed:
        typeof d.diagnosticPassed === 'boolean' ? d.diagnosticPassed : undefined,
      lastUpdated: isoFromField(d.updatedAt),
    };
  }

  const simulationSessions: SimulationSessionRecord[] = (
    sessionDocs as Array<Record<string, unknown>>
  )
    .map((d) => ({
      id: String(d.sessionId || d.id),
      labId: (d.labId as SimulationSessionRecord['labId']) || 'pcr',
      title: String(d.title || 'Saved session'),
      challengeId: String(d.challengeId || ''),
      status: (d.status as SimulationSessionRecord['status']) || 'paused',
      simTime: Number(d.simTime) || 0,
      elapsedSeconds: Number(d.elapsedSeconds) || 0,
      summary: String(d.summary || ''),
      stateSnapshot: (d.stateSnapshot as Record<string, unknown>) || {},
      eventLog: Array.isArray(d.eventLog)
        ? (d.eventLog as SimulationSessionRecord['eventLog'])
        : [],
      createdAt: isoFromField(d.createdAt),
      updatedAt: isoFromField(d.updatedAt),
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const simulationRuns: SimulationRunRecord[] = (runDocs as Array<Record<string, unknown>>)
    .map((d) => ({
      id: String(d.runId || d.id),
      labId: (d.labId as SimulationRunRecord['labId']) || 'pcr',
      challengeId: String(d.challengeId || ''),
      challengeTitle: String(d.challengeTitle || ''),
      difficulty: (d.difficulty as SimulationRunRecord['difficulty']) || 'Beginner',
      status: (d.status as SimulationRunRecord['status']) || 'Completed',
      passed: Boolean(d.passed),
      score: Number(d.score) || 0,
      errorsCount: Number(d.errorsCount) || 0,
      timeSpentSeconds: Number(d.timeSpentSeconds) || 0,
      metricsSummary: String(d.metricsSummary || ''),
      summary: String(d.summary || ''),
      timestamp: isoFromField(d.createdAt),
    }))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const assessments: AssessmentAttempt[] = [];
  const diagnostics: DiagnosticAttempt[] = [];
  for (const d of assessDocs as Array<Record<string, unknown>>) {
    if (d.kind === 'diagnostic') {
      diagnostics.push({
        id: String(d.recordId || d.id),
        courseId: String(d.skillId || ''),
        courseTitle: String(d.skillTitle || ''),
        score: Number(d.score) || 0,
        correctCount: Number(d.correctCount) || 0,
        totalCount: Number(d.totalCount) || 1,
        passed: Boolean(d.passed),
        weakTopics: Array.isArray(d.weakTopics) ? (d.weakTopics as string[]) : [],
        timestamp: isoFromField(d.createdAt),
      });
    } else {
      assessments.push({
        id: String(d.recordId || d.id),
        skillId: String(d.skillId || ''),
        skillTitle: String(d.skillTitle || ''),
        score: Number(d.score) || 0,
        correctCount: Number(d.correctCount) || 0,
        totalCount: Number(d.totalCount) || 1,
        timestamp: isoFromField(d.createdAt),
      });
    }
  }
  assessments.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  diagnostics.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const conversations: TutorConversation[] = (convDocs as Array<Record<string, unknown>>)
    .map((d) => ({
      id: String(d.convId || d.id),
      title: String(d.title || 'Conversation'),
      courseId: typeof d.courseId === 'string' ? d.courseId : undefined,
      courseTitle: typeof d.courseTitle === 'string' ? d.courseTitle : undefined,
      lessonTitle: typeof d.lessonTitle === 'string' ? d.lessonTitle : undefined,
      stage: typeof d.stage === 'string' ? d.stage : undefined,
      textLanguageCode: (d.textLanguageCode as TutorConversation['textLanguageCode']) || 'en-IN',
      audioLanguageCode:
        (d.audioLanguageCode as TutorConversation['audioLanguageCode']) || 'en-IN',
      messages: Array.isArray(d.messages)
        ? (d.messages as TutorConversation['messages'])
        : [],
      createdAt: isoFromField(d.createdAt),
      updatedAt: isoFromField(d.updatedAt),
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const notes: LearningNote[] = (noteDocs as Array<Record<string, unknown>>)
    .map((d) => ({
      id: String(d.noteId || d.id),
      title: String(d.title || 'Note'),
      content: String(d.content || ''),
      courseId: typeof d.courseId === 'string' ? d.courseId : undefined,
      courseTitle: typeof d.courseTitle === 'string' ? d.courseTitle : undefined,
      source: (d.source === 'tutor-export' ? 'tutor-export' : 'manual') as LearningNote['source'],
      createdAt: isoFromField(d.createdAt),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const projects: PortfolioProject[] = (projectDocs as Array<Record<string, unknown>>)
    .map((d) => ({
      id: String(d.projectId || d.id),
      title: String(d.title || 'Project'),
      world: (d.world as PortfolioProject['world']) || 'engineering',
      description: String(d.description || ''),
      artifactType: (d.artifactType as PortfolioProject['artifactType']) || 'Module Project',
      verificationType: (d.verificationType as PortfolioProject['verificationType']) || 'Simulated',
      status: d.status as PortfolioProject['status'],
      metricsSummary: typeof d.metricsSummary === 'string' ? d.metricsSummary : undefined,
      challengeName: typeof d.challengeName === 'string' ? d.challengeName : undefined,
      createdAt: isoFromField(d.createdAt),
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const forgeStates: Record<string, ForgeProjectState> = {};
  for (const d of forgeDocs as Array<Record<string, unknown>>) {
    const id = String(d.projectId || d.id);
    forgeStates[id] = {
      projectId: id,
      selectedSolutionId: String(d.selectedSolutionId || ''),
      completedChecklistIds: Array.isArray(d.completedChecklistIds)
        ? (d.completedChecklistIds as string[])
        : [],
      prototypeNotes: String(d.prototypeNotes || ''),
      decisions: Array.isArray(d.decisions) ? (d.decisions as ForgeProjectState['decisions']) : [],
      failures: Array.isArray(d.failures) ? (d.failures as ForgeProjectState['failures']) : [],
      status: (d.status as ForgeProjectState['status']) || 'Exploring',
      updatedAt: isoFromField(d.updatedAt),
    };
  }

  const instrumentProgress: Record<string, InstrumentProgress> = {};
  for (const d of instDocs as Array<Record<string, unknown>>) {
    const id = String(d.instrumentId || d.id);
    instrumentProgress[id] = {
      instrumentId: id,
      inspectedPartIds: Array.isArray(d.inspectedPartIds) ? (d.inspectedPartIds as string[]) : [],
      completedStepIndices: Array.isArray(d.completedStepIndices)
        ? (d.completedStepIndices as number[])
        : [],
      knowledgeScore: typeof d.knowledgeScore === 'number' ? d.knowledgeScore : undefined,
      passed: Boolean(d.passed),
      updatedAt: isoFromField(d.updatedAt),
    };
  }

  const activities: ActivityItem[] = (actDocs as Array<Record<string, unknown>>)
    .map((d) => ({
      id: String(d.activityId || d.id),
      title: String(d.title || ''),
      type: (d.type as ActivityItem['type']) || 'note',
      timestamp: isoFromField(d.createdAt),
    }))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return {
    profile,
    progress,
    courseProgress,
    simulationSessions,
    simulationRuns,
    assessments,
    diagnostics,
    conversations,
    notes,
    projects,
    forgeStates,
    instrumentProgress,
    activities,
  };
}

const SUBCOLLECTIONS = [
  'skillProgress',
  'courseProgress',
  'simulationSessions',
  'simulationRuns',
  'assessments',
  'conversations',
  'notes',
  'projects',
  'forgeStates',
  'instrumentProgress',
  'activities',
];

export async function deleteAllUserCloudData(uid: string): Promise<void> {
  try {
    for (const sub of SUBCOLLECTIONS) {
      const q = query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(100));
      const snap = await getDocs(q);
      if (snap.empty) continue;
      const batch = writeBatch(db);
      snap.docs.forEach((docSnap) => batch.delete(docSnap.ref));
      await batch.commit();
    }
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}
