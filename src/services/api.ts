import type { SimulationContextSnapshot } from '../simulation/types';
import type {
  LanguageCode,
  LearnerProfile,
  SarvamHealth,
  VisionAnalysisResult,
} from '../types/skillverse';

async function parseApiResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }
  if (!res.ok) {
    const msg = typeof data.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchSarvamHealth(): Promise<SarvamHealth> {
  const res = await fetch('/api/health');
  return parseApiResponse<SarvamHealth>(res);
}

export async function askSarvamTutor(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  profile?: LearnerProfile | null;
  context?: string;
  skillTitle?: string;
  lessonTitle?: string;
  textLanguageLabel?: string;
  stage?: string;
  tutorAction?: string;
  simulationContext?: (Partial<SimulationContextSnapshot> & {
    userActions?: string[];
    previousAttempts?: string[];
  }) | null;
}): Promise<{ model: string; reply: string }> {
  const res = await fetch('/api/sarvam/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiResponse<{ model: string; reply: string }>(res);
}

export async function transcribeWithSaaras(params: {
  audioBlob: Blob;
  filename?: string;
  languageCode?: string;
  mode?: 'transcribe' | 'translate' | 'verbatim' | 'translit' | 'codemix';
}): Promise<{ model: string; transcript: string; language_code: string }> {
  const form = new FormData();
  form.append('audio', params.audioBlob, params.filename || 'voice-question.webm');
  form.append('language_code', params.languageCode || 'unknown');
  form.append('mode', params.mode || 'transcribe');

  const res = await fetch('/api/sarvam/stt', {
    method: 'POST',
    body: form,
  });
  return parseApiResponse<{ model: string; transcript: string; language_code: string }>(res);
}

export async function synthesizeWithBulbul(params: {
  text: string;
  language_code: LanguageCode;
  speaker: string;
  pace?: number;
}): Promise<{ model: string; audioBase64: string; mimeType: string }> {
  const res = await fetch('/api/sarvam/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiResponse<{ model: string; audioBase64: string; mimeType: string }>(res);
}

export async function translateWithMayura(params: {
  text: string;
  source_language_code?: string;
  target_language_code: LanguageCode;
  mode?: 'formal' | 'modern-colloquial' | 'classic-colloquial' | 'code-mixed';
}): Promise<{ model: string; translated_text: string; source_language_code: string; truncated?: boolean }> {
  const res = await fetch('/api/sarvam/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiResponse<{
    model: string;
    translated_text: string;
    source_language_code: string;
    truncated?: boolean;
  }>(res);
}

export interface PrismEvaluationResult {
  model: string;
  answers: {
    is_technically_sound?: { noul?: number };
    depth_level?: { score?: string | number; probabilities?: Record<string, number> };
    next_step?: { choice?: string; probabilities?: Record<string, number> };
  };
}

export async function evaluateAnswerWithPrism(params: {
  topic: string;
  stage: string;
  answer: string;
}): Promise<PrismEvaluationResult> {
  const res = await fetch('/api/sarvam/prism', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseApiResponse<PrismEvaluationResult>(res);
}

export async function analyzeWithSarvamVision(params: {
  file: File;
  language: LanguageCode;
  languageLabel: string;
  category: string;
  question?: string;
}): Promise<VisionAnalysisResult> {
  const form = new FormData();
  form.append('file', params.file);
  form.append('language', params.language);
  form.append('languageLabel', params.languageLabel);
  form.append('category', params.category);
  if (params.question) form.append('question', params.question);

  const res = await fetch('/api/sarvam/vision', {
    method: 'POST',
    body: form,
  });
  return parseApiResponse<VisionAnalysisResult>(res);
}
