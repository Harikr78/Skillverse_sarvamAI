import express from 'express';
import { sarvamJsonRequest, type SarvamHttpError } from '../services/sarvamClient.ts';

const router = express.Router();

interface LearnerProfileInput {
  name?: string;
  discipline?: string;
  role?: string;
  level?: string;
  languageLabel?: string;
  labAccess?: string;
  targetSkills?: string[];
  availableResources?: string[];
}

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: Record<string, unknown>;
}

const TUTOR_ACTION_GUIDANCE: Record<string, string> = {
  explain_concept:
    'Structure the answer as: (1) Plain intuition, (2) Core mechanism/formula, (3) One concrete engineering example.',
  guide_practical:
    'Give numbered step-by-step hands-on instructions the learner can perform right now (preferring digital simulations when physical lab access is limited).',
  troubleshoot_mistake:
    'Diagnose systematically: (1) Likely root cause(s), (2) Quick check to confirm, (3) Step-by-step fix, (4) Safety note.',
  practice_question:
    'Ask ONE targeted, practical scenario question appropriate for the learner level. Do NOT reveal the answer yet; invite the learner to respond.',
  evaluate_answer:
    'Evaluate the learner answer fairly: (1) What is correct, (2) Any misconception or missing detail, (3) Clear corrected explanation, (4) One brief tip.',
  next_activity:
    'Suggest ONE concrete next practical action aligned with the learner discipline, level, daily time, and available resources.',
  give_hint:
    'Provide ONE gentle diagnostic clue that points the learner toward what to inspect inside the simulation WITHOUT revealing the final answer or fix.',
  explain_measurements:
    'Explain ONLY the exact measurements provided in the simulation snapshot (using Ohm’s law, PCR thermal logic, or visual principles as appropriate). Do NOT invent new readings.',
  evaluate_performance:
    'Give fair, constructive feedback on the learner’s actual simulation parameters, errors encountered, and results recorded, plus one actionable next improvement.',
  creative_critique:
    'Offer warm, constructive, subjective artistic feedback on composition, contrast, line hierarchy, and proportion. Explicitly state artistic evaluation is subjective guidance, never an objective grade.',
};

interface SimulationContextInput {
  labId?: string;
  labName?: string;
  challengeTitle?: string;
  stage?: string;
  parametersSummary?: string;
  componentsSummary?: string;
  errorsDetected?: string[];
  resultsSummary?: string;
}

function sanitizeField(val: unknown, fallback: string, maxLen = 120): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.trim().replace(/[\r\n]+/g, ' ').slice(0, maxLen);
  return cleaned || fallback;
}

function buildEducatorSystemPrompt(
  profile: LearnerProfileInput = {},
  context = '',
  skillTitle = '',
  stage = '',
  tutorAction = '',
  sim?: SimulationContextInput | null
): string {
  const name = sanitizeField(profile.name, 'Learner', 60);
  const discipline = sanitizeField(profile.discipline, 'Engineering', 80);
  const role = sanitizeField(profile.role, 'Student', 40);
  const level = sanitizeField(profile.level, 'Beginner', 30);
  const languageLabel = sanitizeField(profile.languageLabel, 'English (India)', 40);
  const labAccess = sanitizeField(profile.labAccess, 'No Physical Lab Access', 60);
  const goals = Array.isArray(profile.targetSkills)
    ? profile.targetSkills
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.trim().slice(0, 50))
        .filter(Boolean)
        .slice(0, 6)
        .join(', ')
    : '';
  const resources = Array.isArray(profile.availableResources)
    ? profile.availableResources
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.trim().slice(0, 50))
        .filter(Boolean)
        .slice(0, 6)
        .join(', ')
    : '';
  const safeSkill = sanitizeField(skillTitle, '', 100);
  const safeStage = sanitizeField(stage, '', 40);
  const safeContext = sanitizeField(context, '', 360);
  const actionRule = TUTOR_ACTION_GUIDANCE[tutorAction] || '';

  const simLines: string[] = [];
  if (sim && typeof sim === 'object') {
    if (sim.labName) simLines.push(`Active virtual lab: ${sanitizeField(sim.labName, '', 80)}`);
    if (sim.challengeTitle) simLines.push(`Active challenge: ${sanitizeField(sim.challengeTitle, '', 120)}`);
    if (sim.stage) simLines.push(`Lab stage: ${sanitizeField(sim.stage, '', 60)}`);
    if (sim.parametersSummary) simLines.push(`Live parameters: ${sanitizeField(sim.parametersSummary, '', 420)}`);
    if (sim.componentsSummary) simLines.push(`Components/reagents: ${sanitizeField(sim.componentsSummary, '', 420)}`);
    if (Array.isArray(sim.errorsDetected) && sim.errorsDetected.length > 0) {
      const safeErrs = sim.errorsDetected
        .filter((e): e is string => typeof e === 'string')
        .map((e) => sanitizeField(e, '', 140))
        .filter(Boolean)
        .slice(0, 6)
        .join(' | ');
      if (safeErrs) simLines.push(`Detected simulation faults: ${safeErrs}`);
    }
    if (sim.resultsSummary) simLines.push(`Deterministic simulation result: ${sanitizeField(sim.resultsSummary, '', 400)}`);
  }

  return [
    'You are the Skillverse AI Learning Companion, a practical, simulation-first engineering and creative educator.',
    `Learner profile: Name=${name}, Role=${role}, Discipline=${discipline}, Level=${level}, Language=${languageLabel}, Lab Access=${labAccess}.`,
    goals ? `Learning goals: ${goals}.` : '',
    resources ? `Available resources: ${resources}.` : '',
    safeSkill ? `Selected skill module: ${safeSkill}.` : '',
    safeStage ? `Current learning stage: ${safeStage}.` : '',
    safeContext ? `Additional context: ${safeContext}.` : '',
    simLines.length > 0 ? ['LIVE SIMULATION SNAPSHOT (ground truth — do NOT override or invent values):', ...simLines].join('\n') : '',
    actionRule ? `Requested tutoring mode: ${actionRule}` : '',
    'Core educator standards:',
    '1. Give structured, practical, concise explanations (~250–350 words max unless asked for more) tailored to the learner proficiency—avoid generic chatbot fluff and always finish every section completely.',
    '2. Encourage experimentation inside digital simulations when physical equipment is unavailable.',
    '3. Treat the simulation snapshot readings as authoritative deterministic ground truth. Never override simulation state, claim a failed run succeeded, or fabricate measurements/constants.',
    '4. Clearly distinguish conceptual simulations from real wet-lab, chemical, or high-voltage safety protocols.',
    '5. Treat creative and human skills with equal respect alongside technical engineering.',
    `6. Respond naturally in ${languageLabel} (keeping standard technical terms clear or code-mixed where helpful).`,
  ]
    .filter(Boolean)
    .join('\n');
}

router.post('/', async (req, res) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawMessages = body.messages;

    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      return res.status(400).json({ error: 'A non-empty messages array is required.' });
    }

    const sanitizedMessages = rawMessages
      .filter(
        (m): m is { role: 'user' | 'assistant'; content: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as Record<string, unknown>).role === 'user' ||
            (m as Record<string, unknown>).role === 'assistant') &&
          typeof (m as Record<string, unknown>).content === 'string' &&
          ((m as Record<string, unknown>).content as string).trim().length > 0
      )
      .slice(-12)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 4000),
      }));

    if (sanitizedMessages.length === 0) {
      return res.status(400).json({ error: 'At least one valid message is required.' });
    }

    const rawTemp = Number(body.temperature);
    const temperature = Number.isFinite(rawTemp) ? Math.min(Math.max(rawTemp, 0), 1) : 0.45;
    const profile =
      body.profile && typeof body.profile === 'object'
        ? (body.profile as LearnerProfileInput)
        : {};
    const context = typeof body.context === 'string' ? body.context : '';
    const skillTitle = typeof body.skillTitle === 'string' ? body.skillTitle : '';
    const stage = typeof body.stage === 'string' ? body.stage : '';
    const tutorAction =
      typeof body.tutorAction === 'string' && body.tutorAction in TUTOR_ACTION_GUIDANCE
        ? body.tutorAction
        : '';
    const simulationContext =
      body.simulationContext && typeof body.simulationContext === 'object'
        ? (body.simulationContext as SimulationContextInput)
        : null;

    const data = await sarvamJsonRequest<ChatCompletionResponse>('/v2/chat/completions', {
      model: 'sarvam-105b-conversations',
      messages: [
        {
          role: 'system',
          content: buildEducatorSystemPrompt(
            profile,
            context,
            skillTitle,
            stage,
            tutorAction,
            simulationContext
          ),
        },
        ...sanitizedMessages,
      ],
      temperature,
      max_tokens: 2048,
    });

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return res.status(502).json({ error: 'Sarvam 105B returned an empty reply.' });
    }

    return res.json({
      model: 'sarvam-105b-conversations',
      reply,
      usage: data.usage ?? null,
    });
  } catch (err) {
    const sarvamErr = err as SarvamHttpError;
    return res.status(sarvamErr.status || 500).json({
      error: sarvamErr.message || 'Unable to complete Sarvam 105B chat request.',
      code: sarvamErr.code || 'CHAT_ERROR',
    });
  }
});

export default router;
