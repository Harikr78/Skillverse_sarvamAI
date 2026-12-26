import express from 'express';
import { sarvamJsonRequest, type SarvamHttpError } from '../services/sarvamClient.ts';

const router = express.Router();

const MAYURA_LANGUAGES = new Set([
  'bn-IN',
  'en-IN',
  'gu-IN',
  'hi-IN',
  'kn-IN',
  'ml-IN',
  'mr-IN',
  'od-IN',
  'pa-IN',
  'ta-IN',
  'te-IN',
]);

const ALLOWED_MODES = new Set([
  'formal',
  'modern-colloquial',
  'classic-colloquial',
  'code-mixed',
]);

interface TranslateResponse {
  translated_text?: string;
  source_language_code?: string;
}

function splitIntoChunks(text: string, maxLen = 900): string[] {
  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < text.length && chunks.length < 3) {
    let end = Math.min(cursor + maxLen, text.length);
    if (end < text.length) {
      const lastSpace = text.lastIndexOf(' ', end);
      if (lastSpace > cursor + 200) end = lastSpace;
    }
    const piece = text.slice(cursor, end).trim();
    if (piece) chunks.push(piece);
    cursor = end;
  }
  return chunks;
}

router.post('/', async (req, res) => {
  if (process.env.ENABLE_MAYURA_TRANSLATION === 'false') {
    return res.status(503).json({
      error: 'Mayura v1 translation module is disabled on the server.',
      code: 'TRANSLATION_DISABLED',
    });
  }

  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';

    if (!rawText) {
      return res.status(400).json({ error: 'Text is required for translation.' });
    }

    const rawSource =
      typeof body.source_language_code === 'string' ? body.source_language_code.trim() : 'auto';
    const sourceLanguageCode =
      rawSource === 'auto' || MAYURA_LANGUAGES.has(rawSource) ? rawSource : 'auto';

    const rawTarget =
      typeof body.target_language_code === 'string' ? body.target_language_code.trim() : 'hi-IN';
    if (!MAYURA_LANGUAGES.has(rawTarget)) {
      return res.status(400).json({
        error: `Mayura v1 does not support target language "${rawTarget}".`,
      });
    }

    const rawMode =
      typeof body.mode === 'string' ? body.mode.trim() : 'modern-colloquial';
    const mode = ALLOWED_MODES.has(rawMode) ? rawMode : 'modern-colloquial';

    const chunks = splitIntoChunks(rawText, 900);
    const translatedParts: string[] = [];
    let detectedSource = sourceLanguageCode;

    for (const chunk of chunks) {
      const data = await sarvamJsonRequest<TranslateResponse>('/translate', {
        input: chunk,
        source_language_code: sourceLanguageCode,
        target_language_code: rawTarget,
        model: 'mayura:v1',
        mode,
      });
      translatedParts.push(data.translated_text || chunk);
      if (data.source_language_code) detectedSource = data.source_language_code;
    }

    return res.json({
      model: 'mayura:v1',
      translated_text: translatedParts.join(' '),
      source_language_code: detectedSource,
      target_language_code: rawTarget,
      truncated: rawText.length > 2700,
    });
  } catch (err) {
    const sarvamErr = err as SarvamHttpError;
    return res.status(sarvamErr.status || 500).json({
      error: sarvamErr.message || 'Mayura v1 translation failed.',
      code: sarvamErr.code || 'TRANSLATE_ERROR',
    });
  }
});

export default router;
