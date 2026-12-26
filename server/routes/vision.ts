import express from 'express';
import multer from 'multer';
import {
  getSarvamKey,
  sarvamJsonRequest,
  type SarvamHttpError,
} from '../services/sarvamClient.ts';

const router = express.Router();
const SARVAM_BASE_URL = 'https://api.sarvam.ai';

const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/tiff',
  'application/pdf',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mime = file.mimetype.split(';')[0].trim().toLowerCase();
    if (ALLOWED_MIME.has(mime)) {
      cb(null, true);
    } else {
      cb(new Error('Supported formats: PNG, JPG, JPEG, TIFF, or PDF (max 10 MB).'));
    }
  },
});

const SUPPORTED_DOC_LANGS = new Set([
  'en-IN',
  'hi-IN',
  'ta-IN',
  'te-IN',
  'bn-IN',
  'mr-IN',
  'gu-IN',
  'kn-IN',
  'ml-IN',
  'pa-IN',
  'od-IN',
]);

interface VisionBlockOut {
  text: string;
  tag?: string;
  confidence?: number;
  page?: number;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractBlocksFromResults(raw: Record<string, unknown>): {
  blocks: VisionBlockOut[];
  extractedText: string;
  pageCount: number;
} {
  const blocks: VisionBlockOut[] = [];
  let pageCount = 0;

  const collectFromArray = (arr: unknown[], pageNum?: number) => {
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      if (typeof obj.text === 'string' && obj.text.trim()) {
        blocks.push({
          text: obj.text.trim(),
          tag:
            typeof obj.tag === 'string'
              ? obj.tag
              : typeof obj.layout_tag === 'string'
                ? obj.layout_tag
                : typeof obj.type === 'string'
                  ? obj.type
                  : undefined,
          confidence: typeof obj.confidence === 'number' ? obj.confidence : undefined,
          page: pageNum,
        });
      }
      if (Array.isArray(obj.blocks)) {
        collectFromArray(obj.blocks, pageNum);
      }
    }
  };

  if (Array.isArray(raw.pages)) {
    pageCount = raw.pages.length;
    raw.pages.forEach((p, idx) => {
      if (!p || typeof p !== 'object') return;
      const pageObj = p as Record<string, unknown>;
      if (Array.isArray(pageObj.blocks)) {
        collectFromArray(pageObj.blocks, idx + 1);
      } else if (typeof pageObj.markdown === 'string' && pageObj.markdown.trim()) {
        blocks.push({ text: pageObj.markdown.trim(), tag: 'page', page: idx + 1 });
      } else if (typeof pageObj.text === 'string' && pageObj.text.trim()) {
        blocks.push({ text: pageObj.text.trim(), tag: 'page', page: idx + 1 });
      }
    });
  } else if (Array.isArray(raw.documents)) {
    for (const d of raw.documents) {
      if (!d || typeof d !== 'object') continue;
      const docObj = d as Record<string, unknown>;
      if (Array.isArray(docObj.pages)) {
        pageCount += docObj.pages.length;
        docObj.pages.forEach((p, idx) => {
          if (!p || typeof p !== 'object') return;
          const pageObj = p as Record<string, unknown>;
          if (Array.isArray(pageObj.blocks)) collectFromArray(pageObj.blocks, idx + 1);
          else if (typeof pageObj.text === 'string' && pageObj.text.trim()) {
            blocks.push({ text: pageObj.text.trim(), tag: 'page', page: idx + 1 });
          }
        });
      }
    }
  } else if (Array.isArray(raw.blocks)) {
    pageCount = 1;
    collectFromArray(raw.blocks, 1);
  } else if (typeof raw.markdown === 'string' && raw.markdown.trim()) {
    pageCount = 1;
    blocks.push({ text: raw.markdown.trim(), tag: 'markdown', page: 1 });
  } else if (typeof raw.text === 'string' && raw.text.trim()) {
    pageCount = 1;
    blocks.push({ text: raw.text.trim(), tag: 'text', page: 1 });
  } else if (raw.results && typeof raw.results === 'object') {
    return extractBlocksFromResults(raw.results as Record<string, unknown>);
  }

  const extractedText = blocks.map((b) => b.text).join('\n\n').slice(0, 12000);
  return { blocks: blocks.slice(0, 80), extractedText, pageCount: pageCount || (blocks.length > 0 ? 1 : 0) };
}

async function fetchJsonWithKey(url: string, init: RequestInit, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const text = await res.text();
    let json: Record<string, unknown> = {};
    if (text) {
      try {
        json = JSON.parse(text) as Record<string, unknown>;
      } catch {
        json = {};
      }
    }
    return { res, json, rawText: text };
  } finally {
    clearTimeout(timer);
  }
}

router.post(
  '/',
  (req, res, next) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err instanceof Error) {
        return res.status(400).json({ error: err.message, code: 'INVALID_FILE' });
      }
      return next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file || req.file.size === 0) {
        return res.status(400).json({ error: 'Please upload a non-empty PNG, JPG, TIFF, or PDF file.' });
      }

      const apiKey = getSarvamKey();
      const rawLang = typeof req.body?.language === 'string' ? req.body.language.trim() : 'en-IN';
      const language = SUPPORTED_DOC_LANGS.has(rawLang) ? rawLang : 'en-IN';
      const languageLabel =
        typeof req.body?.languageLabel === 'string' ? req.body.languageLabel.trim().slice(0, 40) : 'English (India)';
      const userQuestion =
        typeof req.body?.question === 'string' ? req.body.question.trim().slice(0, 500) : '';
      const category =
        typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 60) : 'Technical Material';

      const cleanMime = req.file.mimetype.split(';')[0].trim().toLowerCase();
      const safeName = (req.file.originalname || 'upload.png').replace(/[^a-zA-Z0-9._-]/g, '_');
      const formData = new FormData();
      formData.append('file', new Blob([new Uint8Array(req.file.buffer)], { type: cleanMime }), safeName);
      formData.append('language', language);
      formData.append('output_format', 'json');

      // 1. Submit Document AI parse job to Sarvam Vision
      const submit = await fetchJsonWithKey(
        `${SARVAM_BASE_URL}/doc-ai/v1/job/parse`,
        {
          method: 'POST',
          headers: { 'api-subscription-key': apiKey },
          body: formData,
        },
        30000
      );

      if (!submit.res.ok) {
        const msg =
          (submit.json.error as Record<string, unknown> | undefined)?.message ||
          submit.json.message ||
          submit.json.detail ||
          `Sarvam Document AI returned HTTP ${submit.res.status}.`;
        return res.status(submit.res.status).json({
          error: typeof msg === 'string' ? msg : 'Sarvam Document AI request failed.',
          code: `DOC_AI_${submit.res.status}`,
        });
      }

      const jobId =
        typeof submit.json.job_id === 'string'
          ? submit.json.job_id
          : typeof submit.json.id === 'string'
            ? submit.json.id
            : '';

      if (!jobId) {
        return res.status(502).json({
          error: 'Sarvam Document AI accepted the file but did not return a job_id.',
          code: 'DOC_AI_NO_JOB_ID',
        });
      }

      // 2. Poll job status (bounded ~18s max for responsive UX)
      let jobStatus = String(submit.json.status || 'pending').toLowerCase();
      const terminalStates = new Set(['completed', 'partially_completed', 'failed', 'rejected', 'error']);

      for (let attempt = 0; attempt < 9 && !terminalStates.has(jobStatus); attempt++) {
        await sleep(1800);
        const poll = await fetchJsonWithKey(
          `${SARVAM_BASE_URL}/doc-ai/v1/job/${encodeURIComponent(jobId)}/status`,
          {
            method: 'GET',
            headers: { 'api-subscription-key': apiKey },
          },
          15000
        );
        if (poll.res.ok) {
          jobStatus = String(poll.json.status || poll.json.state || jobStatus).toLowerCase();
        }
      }

      let blocks: VisionBlockOut[] = [];
      let extractedText = '';
      let pageCount = 0;
      let rawStatusNote: string | undefined;

      if (jobStatus === 'completed' || jobStatus === 'partially_completed') {
        const resultsResp = await fetchJsonWithKey(
          `${SARVAM_BASE_URL}/doc-ai/v1/job/${encodeURIComponent(jobId)}/results`,
          {
            method: 'GET',
            headers: { 'api-subscription-key': apiKey },
          },
          20000
        );
        if (resultsResp.res.ok) {
          const parsed = extractBlocksFromResults(resultsResp.json);
          blocks = parsed.blocks;
          extractedText = parsed.extractedText;
          pageCount = parsed.pageCount;
        } else {
          rawStatusNote = `Job finished (${jobStatus}) but /results returned HTTP ${resultsResp.res.status}.`;
        }
      } else if (jobStatus === 'failed' || jobStatus === 'rejected' || jobStatus === 'error') {
        rawStatusNote = `Sarvam Document AI reported job status "${jobStatus}".`;
      } else {
        rawStatusNote = `Sarvam Document AI job ${jobId} is still "${jobStatus}" after polling. Large PDFs or dense scans may take longer to finish.`;
      }

      // 3. Generate grounded explanation via Sarvam 105B ONLY from extracted OCR text
      let explanation: string | undefined;
      if (extractedText.trim().length > 0) {
        try {
          const chatData = await sarvamJsonRequest<{
            choices?: Array<{ message?: { content?: string } }>;
          }>('/v2/chat/completions', {
            model: 'sarvam-105b-conversations',
            messages: [
              {
                role: 'system',
                content: [
                  'You are the Skillverse AI Lab Instructor explaining text extracted by Sarvam Document AI (OCR/layout parser).',
                  `Respond in ${languageLabel}.`,
                  'STRICT HONESTY RULES:',
                  '1. Only explain concepts, equations, labels, and notes that ACTUALLY appear in the extracted text below.',
                  '2. You CANNOT directly see raw wires, resistor color bands, PCB traces, or unmarked visual geometry—if the user uploaded a photo or diagram without clear text labels, explicitly state that limitation instead of claiming component recognition.',
                  '3. Structure concisely: (a) What was actually read from the upload, (b) Concept explanation, (c) Suggested Skillverse modules/labs to practice next.',
                ].join('\n'),
              },
              {
                role: 'user',
                content: [
                  `Upload category: ${category}`,
                  `File name: ${safeName}`,
                  userQuestion ? `Learner question: ${userQuestion}` : 'Explain this material and connect it to relevant Skillverse learning modules.',
                  '--- EXTRACTED TEXT FROM SARVAM DOCUMENT AI ---',
                  extractedText.slice(0, 6000),
                ].join('\n'),
              },
            ],
            temperature: 0.35,
            max_tokens: 1400,
          });
          explanation = chatData?.choices?.[0]?.message?.content?.trim() || undefined;
        } catch {
          explanation = undefined;
        }
      }

      return res.json({
        jobId,
        status: jobStatus,
        fileName: safeName,
        fileType: cleanMime,
        model: 'sarvam-doc-ai-parse',
        extractedText,
        blocks,
        pageCount,
        explanation,
        explanationModel: explanation ? 'sarvam-105b-conversations' : undefined,
        rawStatusNote,
        honestyNotice:
          'Sarvam Document AI extracts text, tables, and document layout from uploaded files. It does NOT claim visual recognition of unlabeled wires, resistor color bands, or raw circuit topology.',
      });
    } catch (err) {
      const sarvamErr = err as SarvamHttpError;
      return res.status(sarvamErr.status || 500).json({
        error: sarvamErr.message || 'Unable to process document with Sarvam Vision.',
        code: sarvamErr.code || 'VISION_ERROR',
      });
    }
  }
);

export default router;
