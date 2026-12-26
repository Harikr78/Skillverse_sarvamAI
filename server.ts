import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import chatRoute from './server/routes/chat.ts';
import sttRoute from './server/routes/stt.ts';
import ttsRoute from './server/routes/tts.ts';
import translateRoute from './server/routes/translate.ts';
import prismRoute from './server/routes/prism.ts';
import visionRoute from './server/routes/vision.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const sarvamConfigured = Boolean(process.env.SARVAM_API_KEY?.trim());
    const mayuraEnabled = process.env.ENABLE_MAYURA_TRANSLATION !== 'false';

    res.json({
      status: 'ok',
      sarvamConfigured,
      mayuraEnabled,
      services: {
        chat: sarvamConfigured ? 'ready' : 'unavailable',
        stt: sarvamConfigured ? 'ready' : 'unavailable',
        tts: sarvamConfigured ? 'ready' : 'unavailable',
        translate: !mayuraEnabled ? 'disabled' : sarvamConfigured ? 'ready' : 'unavailable',
        prism: sarvamConfigured ? 'ready' : 'unavailable',
        vision: sarvamConfigured ? 'ready' : 'unavailable',
      },
    });
  });

  app.use('/api/sarvam/chat', chatRoute);
  app.use('/api/sarvam/stt', sttRoute);
  app.use('/api/sarvam/tts', ttsRoute);
  app.use('/api/sarvam/translate', translateRoute);
  app.use('/api/sarvam/prism', prismRoute);
  app.use('/api/sarvam/vision', visionRoute);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Skillverse server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Skillverse server:', err);
  process.exit(1);
});
