import { Prisma, PrismaClient } from '@prisma/client';
import {
  AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  DepartmentId,
  HydratedAccount,
  IapReceiptRecord,
  LeaderboardEntry,
  pickHigherRank,
  RunRecord,
  SessionRecord,
  ShiftSessionRecord,
  UserRecord,
} from '../types/domain.js';
import { AppError } from '../utils/errors.js';
import type {
  CreateSessionInput,
  CreateUserInput,
  GameRepository,
  RecordPurchaseInput,
  RecordRunInput,
  UpdateProfileInput,
} from './GameRepository.js';

function asAvatarConfig(value: Prisma.JsonValue | null | undefined): AvatarConfig {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as unknown as AvatarConfig;
  }
  return DEFAULT_AVATAR_CONFIG;
}

function asRecord(value: Prisma.JsonValue | null | undefined): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export class PrismaGameRepository implements GameRepository {
  readonly driverName = 'postgres' as const;
  private readonly prisma: PrismaClient;

  constructor(databaseUrl?: string) {
    this.prisma = new PrismaClient(
      databaseUrl
        ? {
            datasources: {
              db: { url: databaseUrl },
            },
          }
        : undefined
    );
  }

  async ping(): Promise<boolean> {
    await this.prisma.$queryRaw`SELECT 1`;
    return true;
  }

  async close(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async findUserById(userId: string): Promise<UserRecord | null> {
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u) return null;
    return {
      id: u.id,
      username: u.username,
      email: u.email,
      passwordHash: u.passwordHash,
      createdAt: u.createdAt.toISOString(),
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    };
  }

  async findUserByIdentifier(identifier: string): Promise<UserRecord | null> {
    const u = await this.prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: identifier, mode: 'insensitive' } },
          { email: { equals: identifier, mode: 'insensitive' } },
        ],
      },
    });
    if (!u) return null;
    return {
      id: u.id,
      username: u.username,
      email: u.email,
      passwordHash: u.passwordHash,
      createdAt: u.createdAt.toISOString(),
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    };
  }

  async findUserConflict(
    username: string,
    email: string
  ): Promise<{ id: string; username: string; email: string } | null> {
    const u = await this.prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: username, mode: 'insensitive' } },
          { email: { equals: email, mode: 'insensitive' } },
        ],
      },
      select: { id: true, username: true, email: true },
    });
    return u ?? null;
  }

  async createUserWithProfile(input: CreateUserInput): Promise<void> {
    const now = new Date();
    await this.prisma.user.create({
      data: {
        id: input.userId,
        username: input.username,
        email: input.email.toLowerCase(),
        passwordHash: input.passwordHash,
        createdAt: now,
        lastLoginAt: now,
        profile: {
          create: {
            displayName: input.displayName,
            department: input.department,
            avatarConfig: input.avatarConfig as unknown as Prisma.InputJsonValue,
            bestDays: 0,
            highestRankId: 'intern',
            totalRuns: 0,
            totalDecisions: 0,
            careerXp: 0,
            currentSalary: 6_000_000,
            wallet: 0,
            language: input.language,
            soundEnabled: input.soundEnabled,
          },
        },
      },
    });
  }

  async updateUserLastLogin(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  }

  async updateUserPasswordAndRevokeSessions(
    userId: string,
    newPasswordHash: string
  ): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash: newPasswordHash },
      }),
      this.prisma.userSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
  }

  async deleteUserAccount(userId: string): Promise<boolean> {
    const deleted = await this.prisma.user.deleteMany({ where: { id: userId } });
    return deleted.count > 0;
  }

  async createSession(input: CreateSessionInput): Promise<SessionRecord> {
    const row = await this.prisma.userSession.create({
      data: {
        id: input.id,
        userId: input.userId,
        tokenHash: input.tokenHash,
        userAgent: input.userAgent,
        ipAddress: input.ipAddress,
        expiresAt: new Date(input.expiresAt),
      },
    });

    return {
      id: row.id,
      userId: row.userId,
      tokenHash: row.tokenHash,
      userAgent: row.userAgent,
      ipAddress: row.ipAddress,
      expiresAt: row.expiresAt.toISOString(),
      revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    const row = await this.prisma.userSession.findUnique({ where: { tokenHash } });
    if (!row) return null;
    return {
      id: row.id,
      userId: row.userId,
      tokenHash: row.tokenHash,
      userAgent: row.userAgent,
      ipAddress: row.ipAddress,
      expiresAt: row.expiresAt.toISOString(),
      revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async revokeSessionById(sessionId: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeSessionByTokenHash(userId: string, tokenHash: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: { userId, tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    await this.prisma.userSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async hydrateAccount(userId: string): Promise<HydratedAccount | null> {
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        endings: { orderBy: { unlockedAt: 'asc' } },
        encounters: true,
        entitlements: { orderBy: { grantedAt: 'asc' } },
        activeSave: true,
        runs: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!u || !u.profile) return null;

    const encounters: Record<string, number> = {};
    for (const e of u.encounters) {
      encounters[e.characterId] = e.encounterCount;
    }

    return {
      user: {
        id: u.id,
        username: u.username,
        email: u.email,
        createdAt: u.createdAt.toISOString(),
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      },
      profile: {
        displayName: u.profile.displayName,
        department: u.profile.department as DepartmentId,
        avatarConfig: asAvatarConfig(u.profile.avatarConfig),
        bestDays: u.profile.bestDays,
        highestRankId: u.profile.highestRankId,
        totalRuns: u.profile.totalRuns,
        totalDecisions: u.profile.totalDecisions,
        careerXp: u.profile.careerXp,
        currentSalary: u.profile.currentSalary,
        wallet: u.profile.wallet,
        language: u.profile.language === 'en' ? 'en' : 'vi',
        soundEnabled: u.profile.soundEnabled,
        updatedAt: u.profile.updatedAt.toISOString(),
      },
      unlockedEndings: u.endings.map((e) => e.endingId),
      encounters,
      entitlements: u.entitlements.map((e) => e.productId),
      activeSave: u.activeSave ? asRecord(u.activeSave.gameState) : null,
      activeSaveVersion: u.activeSave?.version,
      recentRuns: u.runs.map((r) => ({
        id: r.id,
        shiftSessionId: r.shiftSessionId,
        daysSurvived: r.daysSurvived,
        rankId: r.rankId,
        endingId: r.endingId,
        decisionsCount: r.decisionsCount,
        finalStats: {
          kpi: r.finalKpi,
          sanity: r.finalSanity,
          boss: r.finalBoss,
          team: r.finalTeam,
        },
        reviveUsed: r.reviveUsed,
        careerXp: r.careerXp,
        currentSalary: r.currentSalary,
        wallet: r.wallet,
        verified: r.verified,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async updateProfile(
    userId: string,
    updates: UpdateProfileInput
  ): Promise<HydratedAccount['profile'] | null> {
    const existing = await this.prisma.playerProfile.findUnique({ where: { userId } });
    if (!existing) return null;

    await this.prisma.playerProfile.update({
      where: { userId },
      data: {
        displayName: updates.displayName ?? existing.displayName,
        department: updates.department ?? existing.department,
        avatarConfig: updates.avatarConfig
          ? (updates.avatarConfig as unknown as Prisma.InputJsonValue)
          : (existing.avatarConfig as Prisma.InputJsonValue),
        language: updates.language ?? existing.language,
        soundEnabled: updates.soundEnabled ?? existing.soundEnabled,
      },
    });

    const hydrated = await this.hydrateAccount(userId);
    return hydrated?.profile ?? null;
  }

  async upsertActiveSave(
    userId: string,
    gameState: Record<string, unknown>,
    options?: { encounterCharacterId?: string; expectedVersion?: number }
  ): Promise<{ version: number; updatedAt: string }> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.activeSave.findUnique({
        where: { userId },
        select: { version: true },
      });

      if (
        options?.expectedVersion !== undefined &&
        existing &&
        existing.version !== options.expectedVersion
      ) {
        throw new AppError(
          409,
          'SAVE_VERSION_CONFLICT',
          `Expected save version ${options.expectedVersion}, found ${existing.version}`
        );
      }

      const nextVersion = existing ? existing.version + 1 : 1;
      const saved = await tx.activeSave.upsert({
        where: { userId },
        create: {
          userId,
          gameState: gameState as Prisma.InputJsonValue,
          version: nextVersion,
        },
        update: {
          gameState: gameState as Prisma.InputJsonValue,
          version: nextVersion,
        },
      });

      if (options?.encounterCharacterId) {
        await tx.characterEncounter.upsert({
          where: {
            userId_characterId: {
              userId,
              characterId: options.encounterCharacterId,
            },
          },
          create: {
            userId,
            characterId: options.encounterCharacterId,
            encounterCount: 1,
            lastSeenAt: new Date(),
          },
          update: {
            encounterCount: { increment: 1 },
            lastSeenAt: new Date(),
          },
        });
      }

      return { version: saved.version, updatedAt: saved.updatedAt.toISOString() };
    });
  }

  async deleteActiveSave(userId: string): Promise<void> {
    await this.prisma.activeSave.deleteMany({ where: { userId } });
  }

  async createShiftSession(
    userId: string,
    day: number,
    clientVersion: string | null = null
  ): Promise<ShiftSessionRecord> {
    const row = await this.prisma.shiftSession.create({
      data: {
        userId,
        day,
        status: 'active',
        clientVersion,
      },
    });
    return {
      id: row.id,
      userId: row.userId,
      day: row.day,
      status: row.status as ShiftSessionRecord['status'],
      clientVersion: row.clientVersion,
      startedAt: row.startedAt.toISOString(),
      endedAt: row.endedAt ? row.endedAt.toISOString() : null,
    };
  }

  async findShiftSessionById(sessionId: string): Promise<ShiftSessionRecord | null> {
    const row = await this.prisma.shiftSession.findUnique({ where: { id: sessionId } });
    if (!row) return null;
    return {
      id: row.id,
      userId: row.userId,
      day: row.day,
      status: row.status as ShiftSessionRecord['status'],
      clientVersion: row.clientVersion,
      startedAt: row.startedAt.toISOString(),
      endedAt: row.endedAt ? row.endedAt.toISOString() : null,
    };
  }

  async recordRunTransaction(
    input: RecordRunInput
  ): Promise<{ account: HydratedAccount; isNewEnding: boolean }> {
    const isNewEnding = await this.prisma.$transaction(async (tx) => {
      const profile = await tx.playerProfile.findUnique({ where: { userId: input.userId } });
      if (!profile) {
        throw new AppError(404, 'NOT_FOUND', 'Profile not found');
      }

      const existingEnding = await tx.unlockedEnding.findUnique({
        where: {
          userId_endingId: { userId: input.userId, endingId: input.endingId },
        },
      });

      if (input.shiftSessionId) {
        await tx.shiftSession.update({
          where: { id: input.shiftSessionId },
          data: { status: 'completed', endedAt: new Date() },
        });
      }

      await tx.runHistory.create({
        data: {
          id: input.runId,
          userId: input.userId,
          shiftSessionId: input.shiftSessionId ?? null,
          daysSurvived: input.daysSurvived,
          rankId: input.rankId,
          endingId: input.endingId,
          decisionsCount: input.decisionsCount,
          finalKpi: Math.round(input.finalStats.kpi),
          finalSanity: Math.round(input.finalStats.sanity),
          finalBoss: Math.round(input.finalStats.boss),
          finalTeam: Math.round(input.finalStats.team),
          reviveUsed: input.reviveUsed,
          careerXp: input.careerXp,
          currentSalary: input.currentSalary,
          wallet: input.wallet,
          verified: input.verified,
        },
      });

      await tx.unlockedEnding.upsert({
        where: { userId_endingId: { userId: input.userId, endingId: input.endingId } },
        create: { userId: input.userId, endingId: input.endingId },
        update: {},
      });

      await tx.playerProfile.update({
        where: { userId: input.userId },
        data: {
          bestDays: Math.max(profile.bestDays, input.daysSurvived),
          highestRankId: pickHigherRank(profile.highestRankId, input.rankId),
          totalRuns: { increment: 1 },
          totalDecisions: { increment: input.decisionsCount },
          careerXp: Math.max(profile.careerXp, input.careerXp),
          currentSalary: Math.max(profile.currentSalary, input.currentSalary),
          wallet: input.wallet,
        },
      });

      await tx.activeSave.deleteMany({ where: { userId: input.userId } });
      return !existingEnding;
    });

    const account = await this.hydrateAccount(input.userId);
    if (!account) {
      throw new AppError(404, 'NOT_FOUND', 'Account not found after run');
    }
    return { account, isNewEnding };
  }

  async listUserRuns(
    userId: string,
    limit: number,
    offset: number
  ): Promise<{ runs: RunRecord[]; total: number }> {
    const [total, rows] = await Promise.all([
      this.prisma.runHistory.count({ where: { userId } }),
      this.prisma.runHistory.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
    ]);

    return {
      total,
      runs: rows.map((r) => ({
        id: r.id,
        shiftSessionId: r.shiftSessionId,
        daysSurvived: r.daysSurvived,
        rankId: r.rankId,
        endingId: r.endingId,
        decisionsCount: r.decisionsCount,
        finalStats: {
          kpi: r.finalKpi,
          sanity: r.finalSanity,
          boss: r.finalBoss,
          team: r.finalTeam,
        },
        reviveUsed: r.reviveUsed,
        careerXp: r.careerXp,
        currentSalary: r.currentSalary,
        wallet: r.wallet,
        verified: r.verified,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async getLeaderboard(params: {
    limit: number;
    offset: number;
    department?: DepartmentId;
  }): Promise<{ entries: LeaderboardEntry[]; total: number }> {
    const where: Prisma.PlayerProfileWhereInput = params.department
      ? { department: params.department }
      : {};

    const [total, rows] = await Promise.all([
      this.prisma.playerProfile.count({ where }),
      this.prisma.playerProfile.findMany({
        where,
        orderBy: [
          { bestDays: 'desc' },
          { currentSalary: 'desc' },
          { totalDecisions: 'desc' },
        ],
        take: params.limit,
        skip: params.offset,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              _count: { select: { endings: true } },
            },
          },
        },
      }),
    ]);

    return {
      total,
      entries: rows.map((r) => ({
        userId: r.user.id,
        username: r.user.username,
        displayName: r.displayName,
        department: r.department,
        avatarConfig: asAvatarConfig(r.avatarConfig),
        bestDays: r.bestDays,
        highestRankId: r.highestRankId,
        totalRuns: r.totalRuns,
        careerXp: r.careerXp,
        currentSalary: r.currentSalary,
        endingsCount: r.user._count.endings,
      })),
    };
  }

  async listUserEntitlements(userId: string): Promise<string[]> {
    const rows = await this.prisma.entitlement.findMany({
      where: { userId },
      orderBy: { grantedAt: 'asc' },
      select: { productId: true },
    });
    return rows.map((r) => r.productId);
  }

  async findReceiptByTokenHash(purchaseTokenHash: string): Promise<IapReceiptRecord | null> {
    const row = await this.prisma.iapReceipt.findUnique({ where: { purchaseTokenHash } });
    if (!row) return null;
    return {
      id: row.id,
      userId: row.userId,
      platform: row.platform,
      productId: row.productId,
      purchaseTokenHash: row.purchaseTokenHash,
      orderId: row.orderId,
      status: row.status,
      rawPayload: asRecord(row.rawPayload),
      verifiedAt: row.verifiedAt.toISOString(),
      createdAt: row.createdAt.toISOString(),
    };
  }

  async recordReceiptAndGrantEntitlements(input: RecordPurchaseInput): Promise<string[]> {
    await this.prisma.$transaction(async (tx) => {
      await tx.iapReceipt.create({
        data: {
          id: input.receiptId,
          userId: input.userId,
          platform: input.platform,
          productId: input.productId,
          purchaseTokenHash: input.purchaseTokenHash,
          orderId: input.orderId,
          status: input.status,
          rawPayload: input.rawPayload as Prisma.InputJsonValue,
        },
      });

      for (const productId of input.grantProductIds) {
        await tx.entitlement.upsert({
          where: { userId_productId: { userId: input.userId, productId } },
          create: {
            userId: input.userId,
            productId,
            source: input.platform,
          },
          update: {},
        });
      }
    });

    return this.listUserEntitlements(input.userId);
  }

  async getRemoteConfigOverrides(): Promise<Record<string, unknown>> {
    const rows = await this.prisma.remoteConfigEntry.findMany();
    const out: Record<string, unknown> = {};
    for (const row of rows) {
      out[row.key] = row.value;
    }
    return out;
  }
}
