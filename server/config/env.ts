import 'dotenv/config';
import path from 'node:path';
import { z } from 'zod';

export type DbDriver = 'postgres' | 'sqlite';
export type GooglePlayVerifyMode = 'sandbox' | 'google_api';

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  logLevel: string;
  dbDriver: DbDriver;
  databaseUrl: string;
  dbPath: string;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtAccessTtl: string;
  jwtRefreshTtlDays: number;
  corsOrigins: string[];
  rateLimitEnabled: boolean;
  googlePlayPackageName: string;
  googlePlayVerifyMode: GooglePlayVerifyMode;
  googlePlayServiceAccountJson: string | null;
}

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  LOG_LEVEL: z.string().default('info'),
  DB_DRIVER: z.enum(['postgres', 'sqlite']).optional(),
  DATABASE_URL: z.string().optional(),
  DB_PATH: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().optional(),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:5178,capacitor://localhost,https://localhost'),
  RATE_LIMIT_ENABLED: z.string().optional(),
  GOOGLE_PLAY_PACKAGE_NAME: z.string().default('com.officesurvivor.game'),
  GOOGLE_PLAY_VERIFY_MODE: z.enum(['sandbox', 'google_api']).default('sandbox'),
  GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: z.string().optional(),
});

const DEV_ACCESS_SECRET = 'office-survivor-dev-access-secret-key-minimum-32-chars';
const DEV_REFRESH_SECRET = 'office-survivor-dev-refresh-secret-key-minimum-32-chars';

export function loadConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  const parsed = rawEnvSchema.parse(process.env);
  const nodeEnv = overrides.nodeEnv ?? parsed.NODE_ENV;

  const databaseUrl = overrides.databaseUrl ?? parsed.DATABASE_URL ?? '';
  const dbDriver: DbDriver =
    overrides.dbDriver ??
    parsed.DB_DRIVER ??
    (databaseUrl ? 'postgres' : 'sqlite');

  const jwtAccessSecret =
    overrides.jwtAccessSecret ??
    parsed.JWT_ACCESS_SECRET ??
    (nodeEnv === 'production' ? '' : DEV_ACCESS_SECRET);
  const jwtRefreshSecret =
    overrides.jwtRefreshSecret ??
    parsed.JWT_REFRESH_SECRET ??
    (nodeEnv === 'production' ? '' : DEV_REFRESH_SECRET);

  if (nodeEnv === 'production') {
    if (jwtAccessSecret.length < 32 || jwtAccessSecret === DEV_ACCESS_SECRET) {
      throw new Error('JWT_ACCESS_SECRET must be at least 32 characters in production');
    }
    if (jwtRefreshSecret.length < 32 || jwtRefreshSecret === DEV_REFRESH_SECRET) {
      throw new Error('JWT_REFRESH_SECRET must be at least 32 characters in production');
    }
    if (dbDriver === 'postgres' && !databaseUrl) {
      throw new Error('DATABASE_URL is required when DB_DRIVER=postgres in production');
    }
  }

  const corsOrigins =
    overrides.corsOrigins ??
    parsed.CORS_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const rateLimitEnabled =
    overrides.rateLimitEnabled ??
    (parsed.RATE_LIMIT_ENABLED !== undefined
      ? parsed.RATE_LIMIT_ENABLED === 'true'
      : nodeEnv !== 'test');

  const defaultDbPath = path.join(process.cwd(), 'server', 'data', 'office_survivor.db');

  return {
    nodeEnv,
    port: overrides.port ?? parsed.PORT,
    logLevel: overrides.logLevel ?? (nodeEnv === 'test' ? 'silent' : parsed.LOG_LEVEL),
    dbDriver,
    databaseUrl,
    dbPath: overrides.dbPath ?? parsed.DB_PATH ?? defaultDbPath,
    jwtAccessSecret,
    jwtRefreshSecret,
    jwtAccessTtl: overrides.jwtAccessTtl ?? parsed.JWT_ACCESS_TTL,
    jwtRefreshTtlDays: overrides.jwtRefreshTtlDays ?? parsed.JWT_REFRESH_TTL_DAYS,
    corsOrigins,
    rateLimitEnabled,
    googlePlayPackageName: overrides.googlePlayPackageName ?? parsed.GOOGLE_PLAY_PACKAGE_NAME,
    googlePlayVerifyMode: overrides.googlePlayVerifyMode ?? parsed.GOOGLE_PLAY_VERIFY_MODE,
    googlePlayServiceAccountJson:
      overrides.googlePlayServiceAccountJson !== undefined
        ? overrides.googlePlayServiceAccountJson
        : parsed.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON?.trim() || null,
  };
}
