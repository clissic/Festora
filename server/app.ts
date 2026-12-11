import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { attachUser } from './auth';
import { registerRoutes } from './routes';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  if (process.env.CLIENT_ORIGIN) {
    app.use(cors({ origin: process.env.CLIENT_ORIGIN, credentials: true }));
  }
  app.use(attachUser);
  registerRoutes(app);
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'not_found' });
  });
  app.use((error: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
    if (code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ ok: false, error: 'file' });
      return;
    }
    console.error(error);
    res.status(500).json({ ok: false, error: 'server' });
  });
  if (process.env.NODE_ENV === 'production') {
    const dist = path.resolve('dist');
    app.use(express.static(dist));
    app.get('/{*path}', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(dist, 'index.html'));
    });
  }
  return app;
}
