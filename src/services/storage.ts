import type {
  ActivityItem,
  AssessmentAttempt,
  CourseProgress,
  DiagnosticAttempt,
  ForgeProjectState,
  InstrumentProgress,
  LearnerProfile,
  LearningCycleStage,
  LearningNote,
  PortfolioProject,
  SkillProgress,
  TutorConversation,
} from '../types/skillverse';

import type {
  SimulationRunRecord,
  SimulationSessionRecord,
} from '../simulation/types';

const STORAGE_KEYS = {
  PROFILE: 'skillverse_profile_v1',
  PROGRESS: 'skillverse_progress_v1',
  COURSE_PROGRESS: 'skillverse_course_progress_v4',
  PROJECTS: 'skillverse_projects_v1',
  ACTIVITIES: 'skillverse_activities_v1',
  ASSESSMENTS: 'skillverse_assessments_v1',
  DIAGNOSTICS: 'skillverse_diagnostics_v4',
  SIMULATION_RUNS: 'skillverse_simulation_runs_v1',
  FORGE_STATES: 'skillverse_forge_states_v1',
  INSTRUMENT_PROGRESS: 'skillverse_instrument_progress_v1',
  CONVERSATIONS: 'skillverse_tutor_conversations_v4',
  NOTES: 'skillverse_learning_notes_v4',
  SIMULATION_SESSIONS: 'skillverse_simulation_sessions_v5',
};

const VALID_STAGES = new Set<LearningCycleStage>([
  'LEARN',
  'EXPLORE',
  'PRACTISE',
  'TROUBLESHOOT',
  'CREATE',
  'ASSESS',
  'REFLECT',
]);

function normalizeStage(stage: string): LearningCycleStage | null {
  if (VALID_STAGES.has(stage as LearningCycleStage)) {
    return stage as LearningCycleStage;
  }
  if (stage === 'UNDERSTAND') return 'LEARN';
  if (stage === 'EXPERIMENT') return 'PRACTISE';
  if (stage === 'DEMONSTRATE') return 'ASSESS';
  return null;
}

export function loadProfile(): LearnerProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LearnerProfile>;
    if (!parsed || typeof parsed.name !== 'string' || !parsed.name.trim()) return null;
    const fallbackLang = parsed.languageCode || 'en-IN';
    const validRoles: LearnerProfile['role'][] = [
      'Student',
      'Working Engineer',
      'Creator / Freelancer',
      'Career Switcher',
    ];
    return {
      name: parsed.name.trim(),
      discipline: parsed.discipline || 'Mechanical Engineering',
      role: parsed.role && validRoles.includes(parsed.role) ? parsed.role : 'Student',
      level:
        parsed.level === 'Intermediate' || parsed.level === 'Advanced'
          ? parsed.level
          : 'Beginner',
      knownSkills: Array.isArray(parsed.knownSkills) ? parsed.knownSkills : [],
      targetSkills: Array.isArray(parsed.targetSkills) ? parsed.targetSkills : [],
      interests: Array.isArray(parsed.interests) ? parsed.interests : [],
      languageCode: fallbackLang,
      languageLabel: parsed.languageLabel || 'English (India)',
      textLanguageCode: parsed.textLanguageCode || fallbackLang,
      audioLanguageCode: parsed.audioLanguageCode || fallbackLang,
      preferredVoice: parsed.preferredVoice,
      preferredPlaybackRate:
        typeof parsed.preferredPlaybackRate === 'number' ? parsed.preferredPlaybackRate : 1,
      educationBackground: parsed.educationBackground || '',
      softwareExperience: Array.isArray(parsed.softwareExperience)
        ? parsed.softwareExperience
        : [],
      objectives: Array.isArray(parsed.objectives) ? parsed.objectives : [],
      devices: Array.isArray(parsed.devices) ? parsed.devices : [],
      budgetPreference: parsed.budgetPreference === 'mixed' ? 'mixed' : 'free-only',
      learningPreferences: Array.isArray(parsed.learningPreferences)
        ? parsed.learningPreferences
        : [],
      dailyMinutes: Number(parsed.dailyMinutes) || 30,
      labAccess: parsed.labAccess || 'No Physical Lab Access',
      availableResources: Array.isArray(parsed.availableResources)
        ? parsed.availableResources
        : ['Laptop / Desktop browser'],
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveProfile(profile: LearnerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadProgress(): Record<string, SkillProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, SkillProgress>;
    const normalized: Record<string, SkillProgress> = {};
    for (const [skillId, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry !== 'object') continue;
      const stageSet = new Set<LearningCycleStage>();
      if (Array.isArray(entry.completedStages)) {
        for (const s of entry.completedStages) {
          const mapped = normalizeStage(String(s));
          if (mapped) stageSet.add(mapped);
        }
      }
      normalized[skillId] = {
        ...entry,
        skillId,
        completedStages: Array.from(stageSet),
        completed: Boolean(entry.completed),
        lastUpdated: entry.lastUpdated || new Date().toISOString(),
      };
    }
    return normalized;
  } catch {
    return {};
  }
}

export function saveProgress(progress: Record<string, SkillProgress>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCourseProgress(): Record<string, CourseProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COURSE_PROGRESS);
    return raw ? (JSON.parse(raw) as Record<string, CourseProgress>) : {};
  } catch {
    return {};
  }
}

export function saveCourseProgress(states: Record<string, CourseProgress>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.COURSE_PROGRESS, JSON.stringify(states));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDiagnostics(): DiagnosticAttempt[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DIAGNOSTICS);
    return raw ? (JSON.parse(raw) as DiagnosticAttempt[]) : [];
  } catch {
    return [];
  }
}

export function saveDiagnostics(attempts: DiagnosticAttempt[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DIAGNOSTICS, JSON.stringify(attempts.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadProjects(): PortfolioProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<Partial<PortfolioProject>>;
    return parsed
      .filter((p): p is Partial<PortfolioProject> & { id: string; title: string } =>
        Boolean(p && p.id && p.title)
      )
      .map((p) => ({
        id: p.id,
        title: p.title,
        world: p.world || 'engineering',
        description: p.description || p.title,
        artifactType: p.artifactType || 'Module Project',
        verificationType: p.verificationType || 'Simulated',
        status: p.status,
        metricsSummary: p.metricsSummary,
        challengeName: p.challengeName,
        imageDataUrl: p.imageDataUrl,
        createdAt: p.createdAt || new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

export function saveProjects(projects: PortfolioProject[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects.slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAssessments(): AssessmentAttempt[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ASSESSMENTS);
    return raw ? (JSON.parse(raw) as AssessmentAttempt[]) : [];
  } catch {
    return [];
  }
}

export function saveAssessments(attempts: AssessmentAttempt[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ASSESSMENTS, JSON.stringify(attempts.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActivities(): ActivityItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
    return raw ? (JSON.parse(raw) as ActivityItem[]) : [];
  } catch {
    return [];
  }
}

export function appendActivity(
  item: Omit<ActivityItem, 'id' | 'timestamp'>
): ActivityItem[] {
  const current = loadActivities();
  const next: ActivityItem[] = [
    {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    },
    ...current,
  ].slice(0, 50);

  try {
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadSimulationRuns(): SimulationRunRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SIMULATION_RUNS);
    return raw ? (JSON.parse(raw) as SimulationRunRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveSimulationRuns(runs: SimulationRunRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SIMULATION_RUNS, JSON.stringify(runs.slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadForgeStates(): Record<string, ForgeProjectState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FORGE_STATES);
    return raw ? (JSON.parse(raw) as Record<string, ForgeProjectState>) : {};
  } catch {
    return {};
  }
}

export function saveForgeStates(states: Record<string, ForgeProjectState>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.FORGE_STATES, JSON.stringify(states));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadInstrumentProgress(): Record<string, InstrumentProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.INSTRUMENT_PROGRESS);
    return raw ? (JSON.parse(raw) as Record<string, InstrumentProgress>) : {};
  } catch {
    return {};
  }
}

export function saveInstrumentProgress(states: Record<string, InstrumentProgress>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.INSTRUMENT_PROGRESS, JSON.stringify(states));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadConversations(): TutorConversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TutorConversation[];
    return Array.isArray(parsed)
      ? parsed.filter((c) => c && typeof c.id === 'string' && Array.isArray(c.messages))
      : [];
  } catch {
    return [];
  }
}

export function saveConversations(conversations: TutorConversation[]): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.CONVERSATIONS,
      JSON.stringify(conversations.slice(0, 40))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadNotes(): LearningNote[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTES);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LearningNote[];
    return Array.isArray(parsed) ? parsed.filter((n) => n && typeof n.id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveNotes(notes: LearningNote[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes.slice(0, 100)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSimulationSessions(): SimulationSessionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SIMULATION_SESSIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SimulationSessionRecord[];
    return Array.isArray(parsed) ? parsed.filter((s) => s && typeof s.id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSimulationSessions(sessions: SimulationSessionRecord[]): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.SIMULATION_SESSIONS,
      JSON.stringify(sessions.slice(0, 40))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAllLocalData(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

export function exportAllWorkspaceJson(extra?: Record<string, unknown>): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'Skillverse 5.0',
    profile: loadProfile(),
    progress: loadProgress(),
    courseProgress: loadCourseProgress(),
    diagnostics: loadDiagnostics(),
    assessments: loadAssessments(),
    simulationRuns: loadSimulationRuns(),
    simulationSessions: loadSimulationSessions(),
    projects: loadProjects().map(({ imageDataUrl: _img, ...rest }) => rest),
    forgeStates: loadForgeStates(),
    instrumentProgress: loadInstrumentProgress(),
    conversations: loadConversations(),
    notes: loadNotes(),
    activities: loadActivities(),
    ...(extra || {}),
  };
  return JSON.stringify(payload, null, 2);
}
