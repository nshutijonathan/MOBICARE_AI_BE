import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';
import { apiRouter } from './routes';

export function createApp() {
  const app = express();

  // Security headers
  app.use(helmet());

  // CORS
  app.use(
    cors({
      origin: env.corsOrigins.includes('*') ? true : env.corsOrigins,
      credentials: true,
    })
  );

  // Request logging
  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  // Rate limiting on API routes
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please try again shortly.',
        },
      },
    })
  );

  // Body parsers (NOTE: uploads folder is intentionally NEVER served via express.static)
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.use((req, _res, next) => {
    const code = String(req.headers['accept-language'] || 'en').slice(0, 2).toLowerCase();
    req.lang = code === 'fr' || code === 'rw' ? code : 'en';
    next();
  });

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      data: {
        name: 'MobiCare AI API',
        tagline: 'Healthcare, made easier to access.',
        version: '1.0.0',
        docsHint: 'API routes are mounted under /api/v1',
      },
    });
  });

  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
