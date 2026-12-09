import type { NextFunction, Request, Response } from 'express';
import type { Logger } from 'pino';
import { ZodError } from 'zod';
import type { AppConfig } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import type { AuthenticatedRequest } from './auth.js';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
}

export function createErrorHandler(config: AppConfig, logger: Logger) {
  return function errorHandler(
    err: unknown,
    req: AuthenticatedRequest,
    res: Response,
    _next: NextFunction
  ): void {
    const requestId = req.requestId ?? (typeof req.id === 'string' ? req.id : undefined);

    if (err instanceof AppError) {
      if (err.statusCode >= 500) {
        logger.error({ err, requestId, userId: req.userId }, err.message);
      }
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code,
        requestId,
        ...(err.details !== undefined ? { details: err.details } : {}),
      });
      return;
    }

    if (err instanceof ZodError) {
      res.status(400).json({
        error: err.issues[0]?.message ?? 'Validation failed',
        code: 'VALIDATION_ERROR',
        requestId,
        details: config.nodeEnv === 'production' ? undefined : err.issues,
      });
      return;
    }

    if (
      err instanceof SyntaxError &&
      'status' in err &&
      (err as { status?: number }).status === 400
    ) {
      res.status(400).json({
        error: 'Malformed JSON body',
        code: 'INVALID_JSON',
        requestId,
      });
      return;
    }

    logger.error({ err, requestId, userId: req.userId }, 'Unhandled server error');
    res.status(500).json({
      error: config.nodeEnv === 'production' ? 'Internal server error' : String(err),
      code: 'INTERNAL_ERROR',
      requestId,
    });
  };
}
