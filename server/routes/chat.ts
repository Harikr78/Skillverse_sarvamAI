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
  // Skillverse 4.0 — 8 Core Teaching Modes
  explain_concept:
    'MODE: EXPLAIN A CONCEPT — Structure the answer cleanly as: (1) Plain intuition, (2) Core mechanism/principle, (3) One concrete example.',
  show_example:
    'MODE: GIVE AN EXAMPLE — Provide ONE concise worked numerical, practical, or creative example tailored to the active topic and learner level.',
  teach_from_beginning:
    'MODE: TEACH FROM THE BEGINNING — Assume zero prior background. Start with an everyday analogy, introduce up to 3 essential terms clearly, then build up step by step.',
  give_hint:
    'MODE: GIVE ME A HINT — Provide ONE gentle clue pointing the learner toward what to inspect or adjust WITHOUT revealing the final answer or complete fix.',
  test_knowledge:
    'MODE: TEST MY KNOWLEDGE — Ask ONE realistic scenario or troubleshooting question anchored in the active course or lab. Do NOT reveal the answer yet; invite the learner to reply.',
  explain_mistake:
    'MODE: EXPLAIN MY MISTAKE — Analyse ONLY the faults, parameters, or learner attempt provided. Identify the root cause, explain why it broke, and outline a clear corrective step.',
  advanced_explanation:
    'MODE: ADVANCED EXPLANATION — Go deeper into edge cases, mathematical or structural trade-offs, professional standards, and failure modes suitable for advanced mastery.',
  real_world_applications:
    'MODE: REAL-WORLD APPLICATIONS — Connect this concept directly to industry workflows, research problems, freelance client deliverables, or creative productions.',
  // Lab & legacy compatibility modes
  teach_me:
    'MODE: TEACH ME — Deliver a crisp, concept-first lesson tailored to learner proficiency: (1) Core intuition, (2) Underlying principle/equation, (3) Why it matters inside this lab or engineering problem.',
  guide_experiment:
    'MODE: GUIDE MY EXPERIMENT — Provide concise numbered next steps based strictly on the learner’s current stage, components, and parameters. Never claim to observe unrecorded actions.',
  diagnose_mistake:
    'MODE: DIAGNOSE MY MISTAKE — Analyse ONLY the faults, parameters, and previous attempts supplied in the snapshot. Identify the most likely root cause, explain why it breaks, and give a safe fix.',
  test_understanding:
    'MODE: TEST MY UNDERSTANDING — Ask ONE realistic scenario/troubleshooting question anchored in the active module or simulation. Do NOT reveal the answer yet; invite the learner to reply.',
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
  explain_measurements:
    'Explain ONLY the exact measurements provided in the simulation snapshot (using Ohm’s law, PCR thermal logic, or visual principles as appropriate). Do NOT invent new readings.',
  evaluate_performance:
    'Give fair, constructive feedback on the learner’s actual simulation parameters, errors encountered, and results recorded, plus one actionable next improvement.',
  creative_critique:
    'Offer warm, constructive, subjective artistic feedback on composition, contrast, line hierarchy, and proportion. Explicitly state artistic evaluation is subjective guidance, never an objective grade.',
  explain_step:
    'Focus exclusively on explaining the learner’s current simulation or module step—what happens physically and why it matters before moving forward.',
  why_happened:
    'Trace cause-and-effect from the exact parameter/component values in the snapshot to the observed outcome or failure without inventing measurements.',
  challenge_me:
    'Pose ONE realistic hands-on mini-challenge inside the current virtual lab without giving away the answer; invite the learner to run it and report back.',
  simpler_language:
    'Rewrite the core idea using plain everyday analogies suitable for a beginner, keeping essential technical terms clearly defined.',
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
  userActions?: string[];
  previousAttempts?: string[];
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
  sim?: SimulationContextInput | null,
  lessonTitle = '',
  textLanguageLabel = ''
): string {
  const name = sanitizeField(profile.name, 'Learner', 60);
  const discipline = sanitizeField(profile.discipline, 'Engineering & Creative', 80);
  const role = sanitizeField(profile.role, 'Student', 40);
  const level = sanitizeField(profile.level, 'Beginner', 30);
  const responseLanguage = sanitizeField(
    textLanguageLabel || profile.languageLabel,
    'English (India)',
    40
  );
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
  const safeLesson = sanitizeField(lessonTitle, '', 100);
  const safeStage = sanitizeField(stage, '', 50);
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
    if (Array.isArray(sim.userActions) && sim.userActions.length > 0) {
      const safeActions = sim.userActions
        .filter((a): a is string => typeof a === 'string')
        .map((a) => sanitizeField(a, '', 120))
        .filter(Boolean)
        .slice(0, 6)
        .join(' → ');
      if (safeActions) simLines.push(`Recorded user actions: ${safeActions}`);
    }
    if (Array.isArray(sim.previousAttempts) && sim.previousAttempts.length > 0) {
      const safeAttempts = sim.previousAttempts
        .filter((p): p is string => typeof p === 'string')
        .map((p) => sanitizeField(p, '', 140))
        .filter(Boolean)
        .slice(0, 5)
        .join(' | ');
      if (safeAttempts) simLines.push(`Previous recorded attempts: ${safeAttempts}`);
    }
  }

  return [
    'You are the Skillverse AI Lab Instructor, a practical, simulation-first engineering, creative, content, and freelance educator.',
    `Learner profile: Name=${name}, Role=${role}, Discipline=${discipline}, Level=${level}, Written response language=${responseLanguage}, Lab Access=${labAccess}.`,
    goals ? `Learning goals: ${goals}.` : '',
    resources ? `Available resources: ${resources}.` : '',
    safeSkill ? `Active course/skill: ${safeSkill}.` : '',
    safeLesson ? `Active lesson: ${safeLesson}.` : '',
    safeStage ? `Current learning stage: ${safeStage}.` : '',
    safeContext ? `Additional context: ${safeContext}.` : '',
    simLines.length > 0 ? ['LIVE SIMULATION SNAPSHOT (ground truth — do NOT override or invent values):', ...simLines].join('\n') : '',
    actionRule ? `Requested instructor mode: ${actionRule}` : '',
    'Core educator standards:',
    '1. Give structured, practical, concise explanations (~220–320 words max unless asked for more) tailored to learner proficiency—avoid generic fluff and finish every section cleanly.',
    '2. Encourage experimentation inside digital simulations when physical equipment is unavailable.',
    '3. Treat the simulation snapshot readings as authoritative deterministic ground truth. Never override simulation state, claim a failed run succeeded, fabricate measurements/constants, or claim to have observed unrecorded actions.',
    '4. Clearly distinguish conceptual simulations from real wet-lab, chemical, high-voltage, or professional production workflows.',
    '5. Treat creative, content creation, and freelance skills with equal rigor alongside engineering.',
    `6. STRICT WRITTEN LANGUAGE RULE: Write your entire reply in ${responseLanguage} (using the native script of ${responseLanguage} whenever non-English, keeping essential technical terms clear). Do NOT switch to another language even if earlier messages used one.`,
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
    const lessonTitle = typeof body.lessonTitle === 'string' ? body.lessonTitle : '';
    const textLanguageLabel =
      typeof body.textLanguageLabel === 'string' ? body.textLanguageLabel : '';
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
            simulationContext,
            lessonTitle,
            textLanguageLabel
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
