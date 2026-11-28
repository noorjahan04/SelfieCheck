import cookieParser from 'cookie-parser';
import express from 'express';
import { apiNotFound, errorHandler } from './http/errorHandler';
import { authRouter } from './routes/auth';
import { customerLinksRouter } from './routes/customerLinks';
import { staffLinksRouter } from './routes/staffLinks';
import { submissionsRouter } from './routes/submissions';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api/auth', authRouter);
  app.use('/api/links', customerLinksRouter);
  app.use('/api/staff/links', staffLinksRouter);
  app.use('/api/submissions', submissionsRouter);
  app.use('/api', apiNotFound);
  app.use(errorHandler);

  return app;
}
