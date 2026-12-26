export type SimulationLabId = 'pcr' | 'electronics' | 'drawing';
export type SimulationDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface SimulationFault {
  id: string;
  code: string;
  severity: 'error' | 'warning';
  title: string;
  symptom: string;
  cause: string;
  hint: string;
}

export interface SimulationEvaluation {
  challengeId: string;
  challengeTitle: string;
  labId: SimulationLabId;
  difficulty: SimulationDifficulty;
  passed: boolean;
  score: number;
  status: 'Nominal' | 'Suboptimal' | 'Fault' | 'Completed';
  summary: string;
  metricsSummary: string;
  checks: Array<{
    label: string;
    passed: boolean;
    detail: string;
  }>;
  errorsEncountered: string[];
  troubleshootingCorrect?: boolean;
  feedback: string;
}

export interface SimulationChallenge {
  id: string;
  labId: SimulationLabId;
  difficulty: SimulationDifficulty;
  title: string;
  objective: string;
  materials: string[];
  startingSummary: string;
  instructions: string[];
  constraints: string[];
  hints: string[];
  isTroubleshooting?: boolean;
  troubleshootingOptions?: Array<{ id: string; label: string }>;
  correctDiagnosisId?: string;
}

export interface SimulationContextSnapshot {
  labId: SimulationLabId;
  labName: string;
  challengeTitle: string;
  stage: string;
  parametersSummary: string;
  componentsSummary: string;
  errorsDetected: string[];
  resultsSummary: string;
}

export interface SimulationRunRecord {
  id: string;
  labId: SimulationLabId;
  challengeId: string;
  challengeTitle: string;
  difficulty: SimulationDifficulty;
  status: 'Nominal' | 'Suboptimal' | 'Fault' | 'Completed';
  passed: boolean;
  score: number;
  errorsCount: number;
  troubleshootingSolved?: boolean;
  timeSpentSeconds: number;
  metricsSummary: string;
  summary: string;
  timestamp: string;
}

export interface SimulationEventEntry {
  id: string;
  atSimTime: number;
  wallTime: string;
  kind: 'control' | 'parameter' | 'reagent' | 'component' | 'fault' | 'evaluation' | 'session';
  message: string;
}

export interface SimulationSessionRecord {
  id: string;
  labId: SimulationLabId;
  title: string;
  challengeId: string;
  status: 'idle' | 'running' | 'paused' | 'stopped' | 'completed';
  simTime: number;
  elapsedSeconds: number;
  summary: string;
  stateSnapshot: Record<string, unknown>;
  eventLog: SimulationEventEntry[];
  createdAt: string;
  updatedAt: string;
}

