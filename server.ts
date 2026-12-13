import express from 'express';
import fs from 'fs';
import path from 'path';
import { ENV } from './server/src/config/env';
import { apiRateLimiter } from './server/src/middleware/rateLimit';
import { apiRouter } from './server/src/routes/apiRoutes';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', apiRateLimiter, apiRouter);

  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = ENV.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(`InvestIQ AI server running on http://0.0.0.0:${ENV.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start InvestIQ AI server:', err);
  process.exit(1);
});
