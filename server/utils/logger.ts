import pino, { type Logger } from 'pino';
import type { AppConfig } from '../config/env.js';

export function createLogger(config: AppConfig): Logger {
  return pino({
    level: config.logLevel,
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        '*.password',
        '*.currentPassword',
        '*.newPassword',
        '*.refreshToken',
        '*.purchaseToken',
      ],
      censor: '[REDACTED]',
    },
    base: {
      service: 'office-survivor-api',
      env: config.nodeEnv,
    },
  });
}
