import type { NextFunction, Request, Response } from 'express';
import type { AppConfig } from '../config/env.js';
import { verifyAccessToken } from '../utils/crypto.js';
import { AppError } from '../utils/errors.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  requestId?: string;
}

export function createAuthMiddleware(config: AppConfig) {
  return function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next(new AppError(401, 'UNAUTHORIZED', 'Missing authorization token'));
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    try {
      const { userId } = verifyAccessToken(token, config);
      req.userId = userId;
      next();
    } catch {
      next(new AppError(401, 'INVALID_TOKEN', 'Invalid or expired access token'));
    }
  };
}
