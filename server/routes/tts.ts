import express from 'express';
import { sarvamJsonRequest, type SarvamHttpError } from '../services/sarvamClient.ts';

const router = express.Router();

const TTS_SUPPORTED_LANGUAGES = new Set([
  'hi-IN',
  'en-IN',
  'bn-IN',
  'gu-IN',
  'kn-IN',
  'ml-IN',
  'mr-IN',
  'od-IN',
  'pa-IN',
  'ta-IN',
  'te-IN',
]);

const DEFAULT_SPEAKER = 'shubh_enhi_ads';
const SPEAKER_PATTERN = /^[a-z0-9_]{3,64}$/i;

interface TtsResponse {
  audios?: string[];
}

router.post('/', async (req, res) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';

    if (!rawText) {
      return res.status(400).json({ error: 'Text is required for speech synthesis.' });
    }

    const rawLang = typeof body.language_code === 'string' ? body.language_code.trim() : 'en-IN';
    if (!TTS_SUPPORTED_LANGUAGES.has(rawLang)) {
      return res.status(400).json({
        error: `Bulbul v4 Flash does not support language code "${rawLang}".`,
      });
    }

    const rawSpeaker = typeof body.speaker === 'string' ? body.speaker.trim() : DEFAULT_SPEAKER;
    const speaker = SPEAKER_PATTERN.test(rawSpeaker) ? rawSpeaker : DEFAULT_SPEAKER;

    const rawPace = Number(body.pace);
    const pace = Number.isFinite(rawPace) ? Math.min(Math.max(rawPace, 0.5), 2.0) : 1.0;

    const data = await sarvamJsonRequest<TtsResponse>('/text-to-speech', {
      text: rawText.slice(0, 2400),
      language_code: rawLang,
      model: 'bulbul:v4-flash',
      speaker,
      pace,
      speech_sample_rate: 22050,
      output_audio_codec: 'wav',
      enable_preprocessing: true,
    });

    const audioBase64 = data?.audios?.[0];
    if (typeof audioBase64 !== 'string' || !audioBase64) {
      return res.status(502).json({ error: 'Bulbul v4 Flash did not return audio data.' });
    }

    return res.json({
      model: 'bulbul:v4-flash',
      audioBase64,
      mimeType: 'audio/wav',
      speaker,
      language_code: rawLang,
    });
  } catch (err) {
    const sarvamErr = err as SarvamHttpError;
    return res.status(sarvamErr.status || 500).json({
      error: sarvamErr.message || 'Bulbul v4 Flash text-to-speech failed.',
      code: sarvamErr.code || 'TTS_ERROR',
    });
  }
});

export default router;
