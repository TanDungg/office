import crypto from 'node:crypto';
import type { AppConfig } from '../config/env.js';
import type { GameRepository } from '../repositories/GameRepository.js';
import { DEFAULT_AVATAR_CONFIG, DepartmentId, HydratedAccount } from '../types/domain.js';
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  signAccessToken,
  verifyPassword,
} from '../utils/crypto.js';
import { AppError } from '../utils/errors.js';
import type { z } from 'zod';
import type { registerSchema } from '../validators/schemas.js';

export interface AuthMeta {
  userAgent: string | null;
  ipAddress: string | null;
}

export interface AuthTokensResponse {
  token: string;
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

export class AuthService {
  constructor(
    private readonly repo: GameRepository,
    private readonly config: AppConfig
  ) {}

  private async issueTokenPair(userId: string, meta: AuthMeta): Promise<AuthTokensResponse> {
    const refreshToken = generateOpaqueToken();
    const tokenHash = sha256Hex(refreshToken);
    const expiresAt = new Date(
      Date.now() + this.config.jwtRefreshTtlDays * 24 * 60 * 60 * 1000
    ).toISOString();

    await this.repo.createSession({
      id: crypto.randomUUID(),
      userId,
      tokenHash,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
      expiresAt,
    });

    const accessToken = signAccessToken(userId, this.config);
    return {
      token: accessToken,
      accessToken,
      refreshToken,
      expiresIn: this.config.jwtAccessTtl,
    };
  }

  async register(
    data: z.infer<typeof registerSchema>,
    meta: AuthMeta
  ): Promise<AuthTokensResponse & { account: HydratedAccount }> {
    const existing = await this.repo.findUserConflict(data.username, data.email);
    if (existing) {
      throw new AppError(
        409,
        'ACCOUNT_EXISTS',
        existing.username.toLowerCase() === data.username.toLowerCase()
          ? 'Username is already taken'
          : 'Email is already registered'
      );
    }

    const userId = crypto.randomUUID();
    const passwordHash = hashPassword(data.password);
    const guest = data.guestProgress;

    // Google Play / fair progression invariant: every newly registered employee starts fresh as Intern
    await this.repo.createUserWithProfile({
      userId,
      username: data.username,
      email: data.email.toLowerCase(),
      passwordHash,
      displayName: data.displayName || data.username,
      department: (data.department || 'engineering') as DepartmentId,
      avatarConfig: data.avatarConfig || DEFAULT_AVATAR_CONFIG,
      language: guest?.language === 'en' ? 'en' : 'vi',
      soundEnabled: guest?.soundEnabled !== false,
    });

    const tokens = await this.issueTokenPair(userId, meta);
    const account = await this.repo.hydrateAccount(userId);
    if (!account) {
      throw new AppError(500, 'DB_ERROR', 'Failed to hydrate newly created account');
    }

    return { ...tokens, account };
  }

  async login(
    identifier: string,
    password: string,
    meta: AuthMeta
  ): Promise<AuthTokensResponse & { account: HydratedAccount }> {
    const user = await this.repo.findUserByIdentifier(identifier);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid username/email or password');
    }

    await this.repo.updateUserLastLogin(user.id);
    const tokens = await this.issueTokenPair(user.id, meta);
    const account = await this.repo.hydrateAccount(user.id);
    if (!account) {
      throw new AppError(404, 'NOT_FOUND', 'Account not found');
    }

    return { ...tokens, account };
  }

  async refresh(refreshToken: string, meta: AuthMeta): Promise<AuthTokensResponse> {
    const tokenHash = sha256Hex(refreshToken);
    const session = await this.repo.findSessionByTokenHash(tokenHash);

    if (!session) {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid');
    }

    // Reuse detection: if an already-revoked refresh token is presented, revoke the entire family
    if (session.revokedAt) {
      await this.repo.revokeAllUserSessions(session.userId);
      throw new AppError(
        401,
        'TOKEN_REUSE_DETECTED',
        'Refresh token reuse detected. All sessions have been revoked.'
      );
    }

    if (Date.parse(session.expiresAt) <= Date.now()) {
      await this.repo.revokeSessionById(session.id);
      throw new AppError(401, 'REFRESH_TOKEN_EXPIRED', 'Refresh token has expired');
    }

    await this.repo.revokeSessionById(session.id);
    return this.issueTokenPair(session.userId, meta);
  }

  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      await this.repo.revokeSessionByTokenHash(userId, sha256Hex(refreshToken));
      return;
    }
    await this.repo.revokeAllUserSessions(userId);
  }

  async logoutAll(userId: string): Promise<void> {
    await this.repo.revokeAllUserSessions(userId);
  }

  async getMe(userId: string): Promise<HydratedAccount> {
    const account = await this.repo.hydrateAccount(userId);
    if (!account) {
      throw new AppError(404, 'NOT_FOUND', 'Account not found');
    }
    return account;
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    meta: AuthMeta
  ): Promise<AuthTokensResponse> {
    const user = await this.repo.findUserById(userId);
    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'Account not found');
    }
    if (!verifyPassword(currentPassword, user.passwordHash)) {
      throw new AppError(401, 'INVALID_PASSWORD', 'Current password is incorrect');
    }

    const newHash = hashPassword(newPassword);
    await this.repo.updateUserPasswordAndRevokeSessions(userId, newHash);
    return this.issueTokenPair(userId, meta);
  }

  async deleteAccount(userId: string, password: string): Promise<{ ok: true; deletedAt: string }> {
    const user = await this.repo.findUserById(userId);
    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'Account not found');
    }
    if (!verifyPassword(password, user.passwordHash)) {
      throw new AppError(401, 'INVALID_PASSWORD', 'Password confirmation failed');
    }

    const deleted = await this.repo.deleteUserAccount(userId);
    if (!deleted) {
      throw new AppError(404, 'NOT_FOUND', 'Account not found');
    }
    return { ok: true, deletedAt: new Date().toISOString() };
  }
}
