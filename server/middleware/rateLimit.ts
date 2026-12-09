import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import type { AppConfig } from '../config/env.js';

const passThrough = (_req: Request, _res: Response, next: NextFunction) => {
  next();
};

export function createApiRateLimiter(config: AppConfig) {
  if (!config.rateLimitEnabled) return passThrough;

  return rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: 'Too many requests, please slow down.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  });
}

export function createAuthRateLimiter(config: AppConfig) {
  if (!config.rateLimitEnabled) return passThrough;

  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: 'Too many authentication attempts. Please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  });
}
