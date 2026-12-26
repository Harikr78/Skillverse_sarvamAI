import type { SimulationContextSnapshot } from '../simulation/types';

export type WorldId = 'engineering' | 'ai-future' | 'interdisciplinary' | 'creative';

export type PageId =
  | 'landing'
  | 'onboarding'
  | 'dashboard'
  | 'explore'
  | 'skill-detail'
  | 'missions'
  | 'instruments'
  | 'forge'
  | 'vision'
  | 'labs'
  | 'companion'
  | 'portfolio'
  | 'progress'
  | 'settings';

export type SimulationId =
  | 'pcr'
  | 'electronics'
  | 'drawing'
  | 'video-editing'
  | 'design-typography'
  | 'photography'
  | 'content-storyboard';

export type LanguageCode =
  | 'en-IN'
  | 'hi-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'gu-IN'
  | 'kn-IN'
  | 'ml-IN'
  | 'pa-IN'
  | 'od-IN';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeName: string;
}

export type LearnerObjective =
  | 'career'
  | 'research'
  | 'freelancing'
  | 'entrepreneurship'
  | 'creative'
  | 'academics';

export type LearningPreference =
  | 'simulations'
  | 'step-by-step'
  | 'projects'
  | 'audio-first'
  | 'reading';

export interface LearnerProfile {
  name: string;
  discipline: string;
  role: 'Student' | 'Working Engineer' | 'Creator / Freelancer' | 'Career Switcher';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  knownSkills: string[];
  targetSkills: string[];
  interests: string[];
  languageCode: LanguageCode;
  languageLabel: string;
  // Skillverse 4.0 progressive profile & decoupled language fields
  textLanguageCode?: LanguageCode;
  audioLanguageCode?: LanguageCode;
  preferredVoice?: string;
  preferredPlaybackRate?: number;
  educationBackground?: string;
  softwareExperience?: string[];
  objectives?: LearnerObjective[];
  devices?: string[];
  budgetPreference?: 'free-only' | 'mixed';
  learningPreferences?: LearningPreference[];
  dailyMinutes: number;
  labAccess: 'Full Lab Access' | 'Partial Equipment' | 'No Physical Lab Access';
  availableResources: string[];
  // Skillverse 5.0 explanation, accessibility & notification preferences
  explanationLevel?: 'simple' | 'balanced' | 'technical';
  reducedMotion?: boolean;
  textSize?: 'normal' | 'large';
  notificationsEnabled?: boolean;
  createdAt?: string;
}

export type LearningCycleStage =
  | 'LEARN'
  | 'EXPLORE'
  | 'PRACTISE'
  | 'TROUBLESHOOT'
  | 'CREATE'
  | 'ASSESS'
  | 'REFLECT';

export type CourseStageId =
  | 'foundations'
  | 'terminology'
  | 'theory'
  | 'tools'
  | 'worked-examples'
  | 'guided-practice'
  | 'independent-exercises'
  | 'intermediate-advanced'
  | 'troubleshooting'
  | 'real-world-projects'
  | 'assessment'
  | 'professional-application';

export type CourseEntryMode = 'zero' | 'diagnostic' | 'continue' | 'projects';

export type CourseCategory =
  | 'Engineering'
  | 'AI & Future'
  | 'Interdisciplinary'
  | 'Visual & Creative'
  | 'Content Creation'
  | 'Freelancing & Income';

export interface AssessmentQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export interface CourseStageContent {
  id: CourseStageId;
  title: string;
  summary: string;
  body: string[];
  actionPrompt: string;
  hint?: string;
}

export interface CourseDefinition {
  id: string;
  title: string;
  world: WorldId;
  category: CourseCategory;
  subField: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationHours: number;
  simulationId?: SimulationId;
  summary: string;
  introduction: string;
  prerequisites: string[];
  prerequisiteCourseIds?: string[];
  objectives: string[];
  requiredKnowledge: string[];
  requiredSoftware: string[];
  requiredEquipment: string[];
  freeAlternatives: string[];
  supportedLanguages: string[];
  applications: string[];
  professionalApplications: string[];
  freelanceUseCases?: string[];
  learningResources: Array<{ title: string; type: 'Free Guide' | 'Documentation' | 'Tool' | 'Practice'; note: string }>;
  glossary: GlossaryEntry[];
  practicalExercises: string[];
  curriculum: CourseStageContent[];
  diagnosticQuestions: AssessmentQuestion[];
  assessments: AssessmentQuestion[];
  createBrief: {
    title: string;
    deliverable: string;
    checklist: string[];
  };
  troubleshootScenario: {
    symptom: string;
    cause: string;
    fix: string;
  };
  reflectPrompt: string;
  tags: string[];
}

export interface SkillModule {
  id: string;
  title: string;
  world: WorldId;
  subField: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationHours: number;
  simulationId?: SimulationId;
  summary: string;
  introduction: string;
  prerequisites: string[];
  objectives: string[];
  requiredKnowledge: string[];
  applications: string[];
  learnKeyPoints: string[];
  exploreItems: Array<{ name: string; role: string }>;
  troubleshootScenario: {
    symptom: string;
    cause: string;
    fix: string;
  };
  createBrief: {
    title: string;
    deliverable: string;
    checklist: string[];
  };
  reflectPrompt: string;
  stages: Record<LearningCycleStage, string>;
  assessments: AssessmentQuestion[];
}

export interface AssessmentAttempt {
  id: string;
  skillId: string;
  skillTitle: string;
  score: number;
  correctCount: number;
  totalCount: number;
  timestamp: string;
}

export interface DiagnosticAttempt {
  id: string;
  courseId: string;
  courseTitle: string;
  score: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  weakTopics: string[];
  timestamp: string;
}

export interface CourseProgress {
  courseId: string;
  entryMode: CourseEntryMode;
  completedStageIds: CourseStageId[];
  skippedStageIds: CourseStageId[];
  currentStageId: CourseStageId;
  diagnosticPassed?: boolean;
  lastUpdated: string;
}

export interface SkillProgress {
  skillId: string;
  completedStages: LearningCycleStage[];
  assessmentScore?: number;
  lastAttemptAt?: string;
  reflectionNote?: string;
  projectSubmitted?: boolean;
  projectNote?: string;
  completed: boolean;
  lastUpdated: string;
}

export interface TutorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  textLanguageCode: LanguageCode;
  timestamp: string;
  mode?: TutorActionId;
  translatedByLang?: Partial<Record<LanguageCode, string>>;
}

export interface TutorConversation {
  id: string;
  title: string;
  courseId?: string;
  courseTitle?: string;
  lessonTitle?: string;
  stage?: string;
  textLanguageCode: LanguageCode;
  audioLanguageCode: LanguageCode;
  messages: TutorChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface LearningNote {
  id: string;
  title: string;
  content: string;
  courseId?: string;
  courseTitle?: string;
  source: 'manual' | 'tutor-export';
  createdAt: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  world: WorldId;
  description: string;
  artifactType:
    | 'PCR Run'
    | 'Breadboard Circuit'
    | 'Creative Sketch'
    | 'Module Project'
    | 'Video Edit Plan'
    | 'Design Layout'
    | 'Photography Study'
    | 'Content Storyboard';
  verificationType: 'Simulated' | 'Verified Real-World';
  status?: 'Nominal' | 'Suboptimal' | 'Fault' | 'Completed';
  metricsSummary?: string;
  challengeName?: string;
  imageDataUrl?: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  timestamp: string;
  type: 'simulation' | 'assessment' | 'diagnostic' | 'ai-tutor' | 'profile' | 'reflection' | 'project' | 'note';
}

export interface SarvamHealth {
  status: string;
  sarvamConfigured: boolean;
  mayuraEnabled: boolean;
  services: {
    chat: string;
    stt: string;
    tts: string;
    translate: string;
    prism?: string;
    vision?: string;
  };
}

export interface WorldMeta {
  id: WorldId;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  accentText: string;
  borderHover: string;
  surfaceTint: string;
  imageUrl: string;
  disciplines: string[];
}

export interface TutorHandoffContext {
  skillId?: string;
  skillTitle?: string;
  lessonTitle?: string;
  stage?: LearningCycleStage;
  stageLabel?: string;
  note?: string;
  suggestedAction?: TutorActionId;
  simulationContext?: SimulationContextSnapshot;
}

export type TutorActionId =
  | 'explain_concept'
  | 'show_example'
  | 'teach_from_beginning'
  | 'give_hint'
  | 'test_knowledge'
  | 'explain_mistake'
  | 'advanced_explanation'
  | 'real_world_applications'
  // Legacy / lab-specific actions retained for compatibility
  | 'teach_me'
  | 'guide_experiment'
  | 'diagnose_mistake'
  | 'test_understanding'
  | 'guide_practical'
  | 'troubleshoot_mistake'
  | 'practice_question'
  | 'evaluate_answer'
  | 'next_activity'
  | 'explain_measurements'
  | 'evaluate_performance'
  | 'creative_critique'
  | 'explain_step'
  | 'why_happened'
  | 'challenge_me'
  | 'simpler_language';

export interface ForgeDecisionEntry {
  id: string;
  title: string;
  rationale: string;
  timestamp: string;
}

export interface ForgeFailureEntry {
  id: string;
  failure: string;
  improvement: string;
  timestamp: string;
}

export interface ForgeProjectState {
  projectId: string;
  selectedSolutionId: string;
  completedChecklistIds: string[];
  prototypeNotes: string;
  decisions: ForgeDecisionEntry[];
  failures: ForgeFailureEntry[];
  status: 'Exploring' | 'Prototyping' | 'Completed';
  reportGeneratedAt?: string;
  updatedAt: string;
}

export interface InstrumentProgress {
  instrumentId: string;
  inspectedPartIds: string[];
  completedStepIndices: number[];
  knowledgeScore?: number;
  passed: boolean;
  updatedAt: string;
}

export interface VisionBlock {
  text: string;
  tag?: string;
  confidence?: number;
  page?: number;
}

export interface VisionAnalysisResult {
  jobId: string;
  status: string;
  fileName: string;
  fileType: string;
  model: string;
  extractedText: string;
  blocks: VisionBlock[];
  pageCount: number;
  explanation?: string;
  explanationModel?: string;
  honestyNotice: string;
  rawStatusNote?: string;
}
