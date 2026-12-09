import crypto from 'node:crypto';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { loadConfig, type AppConfig } from './config/env.js';
import { buildOpenApiSpec } from './docs/openapi.js';
import { createAuthMiddleware, type AuthenticatedRequest } from './middleware/auth.js';
import { createErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createApiRateLimiter, createAuthRateLimiter } from './middleware/rateLimit.js';
import type { GameRepository } from './repositories/GameRepository.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createConfigRouter } from './routes/configRoutes.js';
import { createGameRouter } from './routes/gameRoutes.js';
import { createLeaderboardRouter } from './routes/leaderboardRoutes.js';
import { createLiveRouter } from './routes/liveRoutes.js';
import { createProfileRouter } from './routes/profileRoutes.js';
import { createStoreRouter } from './routes/storeRoutes.js';
import { AuthService } from './services/authService.js';
import { ConfigService } from './services/configService.js';
import { GameService } from './services/gameService.js';
import { StoreService } from './services/storeService.js';
import { createLogger } from './utils/logger.js';

const LOCAL_DEV_ORIGIN_RE =
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

function isLocalDevOrigin(origin: string): boolean {
  return LOCAL_DEV_ORIGIN_RE.test(origin);
}

export function createApp(
  repo: GameRepository,
  config: AppConfig = loadConfig()
): Express {
  const app = express();
  const logger = createLogger(config);

  app.set('trust proxy', 1);

  // Request ID tracking
  app.use((req: AuthenticatedRequest, res, next) => {
    const incoming = req.headers['x-request-id'];
    const requestId =
      typeof incoming === 'string' && incoming.trim().length > 0
        ? incoming.trim()
        : crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  });

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as AuthenticatedRequest).requestId ?? crypto.randomUUID(),
    })
  );

  // Security headers (allow Swagger UI inline assets only under /api/docs)
  const defaultHelmet = helmet();
  const docsHelmet = helmet({ contentSecurityPolicy: false });
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/docs')) {
      docsHelmet(req, res, next);
      return;
    }
    defaultHelmet(req, res, next);
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        if (config.nodeEnv === 'development' && isLocalDevOrigin(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '512kb' }));

  // Local TikTok LIVE / TikFinity webhook & SSE bridge (before general rate limiter)
  app.use('/api/live', createLiveRouter());

  const apiLimiter = createApiRateLimiter(config);
  const authLimiter = createAuthRateLimiter(config);
  app.use('/api', apiLimiter);

  // Health & readiness probes
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'office-survivor-api',
      driver: repo.driverName,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/ready', async (_req, res) => {
    try {
      const ok = await repo.ping();
      if (!ok) {
        res.status(503).json({ status: 'degraded', database: 'unreachable' });
        return;
      }
      res.json({
        status: 'ready',
        database: 'connected',
        driver: repo.driverName,
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({ status: 'degraded', database: 'error' });
    }
  });

  // OpenAPI / Swagger UI
  const openApiSpec = buildOpenApiSpec();
  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // Services & Routers
  const requireAuth = createAuthMiddleware(config);
  const authService = new AuthService(repo, config);
  const gameService = new GameService(repo);
  const storeService = new StoreService(repo, config);
  const configService = new ConfigService(repo);

  app.use('/api/auth', createAuthRouter(authService, requireAuth, authLimiter));
  app.use('/api/profile', createProfileRouter(repo, requireAuth));
  app.use('/api/game', createGameRouter(gameService, requireAuth));
  app.use('/api/leaderboard', createLeaderboardRouter(gameService));
  app.use('/api/store', createStoreRouter(storeService, requireAuth));
  app.use('/api/config', createConfigRouter(configService));

  app.use(notFoundHandler);
  app.use(createErrorHandler(config, logger));

  return app;
}
