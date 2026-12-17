import { randomUUID } from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { env } from './config/env.js';
import { securityHeaders } from './config/security.js';
import { errorHandler, notFound } from './middlewares/error-handler.js';
import { apiRoutes } from './routes/api.js';
import { landingRoutes } from './routes/landing.js';
import { futureModuleRoutes } from './routes/future-modules.js';
import { AppError } from './utils/app-error.js';

export function createApp({ config = env, logger } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', false);
  app.use((req, res, next) => {
    res.locals.requestId = randomUUID();
    res.setHeader('X-Request-ID', res.locals.requestId);
    next();
  });
  app.use(securityHeaders(config));
  if (config.CORS_ORIGINS.length) {
    app.use(
      '/api',
      cors({
        origin(origin, callback) {
          if (!origin || config.CORS_ORIGINS.includes(origin)) return callback(null, true);
          callback(
            new AppError('Origen no permitido.', { statusCode: 403, code: 'ORIGIN_NOT_ALLOWED' }),
          );
        },
        credentials: false,
        methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        maxAge: 600,
      }),
    );
  }
  app.use(
    '/api',
    rateLimit({
      windowMs: config.API_RATE_LIMIT_WINDOW_MS,
      limit: config.API_RATE_LIMIT_MAX,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler(req, res) {
        res.status(429).json({
          success: false,
          message: 'Demasiadas solicitudes. Intenta de nuevo más tarde.',
          code: 'RATE_LIMIT_EXCEEDED',
        });
      },
    }),
  );
  app.use('/api', express.json({ limit: config.REQUEST_BODY_LIMIT }));
  app.use('/api', express.urlencoded({ extended: false, limit: config.REQUEST_BODY_LIMIT }));
  app.use('/api/v1', apiRoutes());
  app.use(futureModuleRoutes());
  app.use(landingRoutes());
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
