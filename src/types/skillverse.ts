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
  | 'portfolio';

export type SimulationId = 'pcr' | 'electronics' | 'drawing';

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

export interface LearnerProfile {
  name: string;
  discipline: string;
  role: 'Student' | 'Working Engineer';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  knownSkills: string[];
  targetSkills: string[];
  interests: string[];
  languageCode: LanguageCode;
  languageLabel: string;
  dailyMinutes: number;
  labAccess: 'Full Lab Access' | 'Partial Equipment' | 'No Physical Lab Access';
  availableResources: string[];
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

export interface AssessmentQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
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

export interface PortfolioProject {
  id: string;
  title: string;
  world: WorldId;
  description: string;
  artifactType: 'PCR Run' | 'Breadboard Circuit' | 'Creative Sketch' | 'Module Project';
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
  type: 'simulation' | 'assessment' | 'ai-tutor' | 'profile' | 'reflection' | 'project';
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
  stage?: LearningCycleStage;
  note?: string;
  suggestedAction?: TutorActionId;
  simulationContext?: SimulationContextSnapshot;
}

export type TutorActionId =
  | 'teach_me'
  | 'guide_experiment'
  | 'diagnose_mistake'
  | 'test_understanding'
  | 'explain_concept'
  | 'guide_practical'
  | 'troubleshoot_mistake'
  | 'practice_question'
  | 'evaluate_answer'
  | 'next_activity'
  | 'give_hint'
  | 'explain_measurements'
  | 'evaluate_performance'
  | 'creative_critique'
  | 'explain_step'
  | 'why_happened'
  | 'show_example'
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
