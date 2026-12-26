import express from 'express';
import { sarvamJsonRequest, type SarvamHttpError } from '../services/sarvamClient.ts';

const router = express.Router();

interface PrismAnswer {
  noul?: number;
  choice?: string;
  score?: number | string;
  probabilities?: Record<string, number>;
}

interface PrismResponse {
  answers?: Record<string, PrismAnswer>;
  model?: string;
}

/**
 * Proxies structured rubric evaluation to official Sarvam Prism (POST /v2/systemone).
 * Never fabricates fallback scores if the service returns an error or is unavailable.
 */
router.post('/', async (req, res) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 160) : '';
    const answer = typeof body.answer === 'string' ? body.answer.trim().slice(0, 2400) : '';
    const stage = typeof body.stage === 'string' ? body.stage.trim().slice(0, 60) : 'Learning';

    if (!answer) {
      return res.status(400).json({ error: 'Learner explanation text is required for evaluation.' });
    }

    const state = [
      topic ? `Topic: ${topic}` : 'Topic: Engineering / Creative Learning',
      `Stage: ${stage}`,
      `Learner response: ${answer}`,
    ].join('\n');

    const data = await sarvamJsonRequest<PrismResponse>('/v2/systemone', {
      model: 'sarvam-prism',
      state,
      questions: {
        is_technically_sound: {
          type: 'noul',
          instructions: 'Is the learner response conceptually sound and free of major misconceptions?',
        },
        depth_level: {
          type: 'score',
          instructions: 'Rate the conceptual accuracy and practical reasoning of this response.',
          criteria: ['Incorrect', 'Partial', 'Developing', 'Proficient', 'Strong'],
        },
        next_step: {
          type: 'choice',
          instructions: 'What is the best immediate tutoring action?',
          criteria: {
            review_basics: 'Needs foundational explanation',
            practice_simulation: 'Ready to test inside a simulation',
            advance_challenge: 'Ready for a harder troubleshooting challenge',
          },
        },
      },
    });

    if (!data || !data.answers) {
      return res.status(502).json({ error: 'Sarvam Prism returned an empty decision payload.' });
    }

    return res.json({
      model: 'sarvam-prism',
      answers: data.answers,
    });
  } catch (err) {
    const sarvamErr = err as SarvamHttpError;
    return res.status(sarvamErr.status || 500).json({
      error: sarvamErr.message || 'Sarvam Prism evaluation failed.',
      code: sarvamErr.code || 'PRISM_ERROR',
    });
  }
});

export default router;
