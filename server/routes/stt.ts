import express from 'express';
import multer from 'multer';
import { sarvamMultipartRequest, type SarvamHttpError } from '../services/sarvamClient.ts';

const router = express.Router();

const ALLOWED_AUDIO_MIME = new Set([
  'audio/webm',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/ogg',
  'audio/flac',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const baseMime = file.mimetype.split(';')[0].trim().toLowerCase();
    if (ALLOWED_AUDIO_MIME.has(baseMime) || baseMime.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported audio format. Please upload WAV, MP3, WebM, M4A, or OGG audio.'));
    }
  },
});

const SUPPORTED_MODES = new Set(['transcribe', 'translate', 'verbatim', 'translit', 'codemix']);
const SUPPORTED_LANGUAGES = new Set([
  'unknown',
  'en-IN',
  'hi-IN',
  'bn-IN',
  'ta-IN',
  'te-IN',
  'gu-IN',
  'kn-IN',
  'ml-IN',
  'mr-IN',
  'od-IN',
  'pa-IN',
  'as-IN',
  'brx-IN',
  'doi-IN',
  'kok-IN',
  'ks-IN',
  'mai-IN',
  'mni-IN',
  'ne-IN',
  'sa-IN',
  'sat-IN',
  'sd-IN',
  'ur-IN',
]);

interface SttResponse {
  transcript?: string;
  language_code?: string;
  language_probability?: number | null;
}

router.post('/', (req, res, next) => {
  upload.single('audio')(req, res, (err: unknown) => {
    if (err instanceof Error) {
      return res.status(400).json({ error: err.message, code: 'INVALID_AUDIO' });
    }
    return next();
  });
}, async (req, res) => {
  try {
    if (!req.file || req.file.size === 0) {
      return res.status(400).json({ error: 'Please provide a non-empty audio recording.' });
    }

    const rawLang = typeof req.body?.language_code === 'string' ? req.body.language_code.trim() : 'unknown';
    const languageCode = SUPPORTED_LANGUAGES.has(rawLang) ? rawLang : 'unknown';

    const rawMode = typeof req.body?.mode === 'string' ? req.body.mode.trim() : 'transcribe';
    const mode = SUPPORTED_MODES.has(rawMode) ? rawMode : 'transcribe';

    const cleanMime = req.file.mimetype.split(';')[0].trim() || 'audio/webm';
    const blob = new Blob([new Uint8Array(req.file.buffer)], { type: cleanMime });
    const safeName = (req.file.originalname || 'recording.webm').replace(/[^a-zA-Z0-9._-]/g, '_');

    const formData = new FormData();
    formData.append('file', blob, safeName);
    formData.append('model', 'saaras:v4');
    formData.append('mode', mode);
    formData.append('language_code', languageCode);

    const data = await sarvamMultipartRequest<SttResponse>('/speech-to-text', formData);

    return res.json({
      model: 'saaras:v4',
      transcript: typeof data.transcript === 'string' ? data.transcript : '',
      language_code: data.language_code || languageCode,
      language_probability: data.language_probability ?? null,
    });
  } catch (err) {
    const sarvamErr = err as SarvamHttpError;
    return res.status(sarvamErr.status || 500).json({
      error: sarvamErr.message || 'Saaras v4 speech-to-text failed.',
      code: sarvamErr.code || 'STT_ERROR',
    });
  }
});

export default router;
