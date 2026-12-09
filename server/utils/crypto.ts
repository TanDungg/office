import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { AppConfig } from '../config/env.js';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString('base64url');
}

export interface AccessTokenPayload {
  sub: string;
  typ: 'access';
}

export function signAccessToken(userId: string, config: AppConfig): string {
  const options: SignOptions = {
    expiresIn: config.jwtAccessTtl as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId, typ: 'access' } satisfies AccessTokenPayload, config.jwtAccessSecret, options);
}

export function verifyAccessToken(token: string, config: AppConfig): { userId: string } {
  const payload = jwt.verify(token, config.jwtAccessSecret) as Partial<AccessTokenPayload>;
  if (!payload || typeof payload.sub !== 'string' || (payload.typ && payload.typ !== 'access')) {
    throw new Error('Invalid token subject');
  }
  return { userId: payload.sub };
}
