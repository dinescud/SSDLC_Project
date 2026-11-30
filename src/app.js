import express from 'express';
import helmet from 'helmet';
import { roomsRouter } from './rooms/routes.js';

/**
 * Builds the Express application. Kept separate from server.js so tests can
 * exercise it without opening a port.
 */
export function createApp({ version = process.env.RENDER_GIT_COMMIT ?? 'dev' } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  // Used by the deploy smoke test and the scheduled watch workflow.
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', version });
  });

  app.use('/rooms', roomsRouter());

  app.use((_req, res) => {
    res.status(404).json({ error: 'not_found' });
  });

  // Never leak stack traces to clients. Express needs all four arguments to treat this as an error handler.
  app.use((err, _req, res, _next) => {
    console.error(JSON.stringify({ level: 'error', msg: err.message }));
    res.status(500).json({ error: 'internal_error' });
  });

  return app;
}
