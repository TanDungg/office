import crypto from 'node:crypto';
import type { GameRepository } from '../repositories/GameRepository.js';
import {
  DepartmentId,
  HydratedAccount,
  LeaderboardEntry,
  RANK_BASE_SALARY,
  RANK_ORDER,
  RankId,
  RunRecord,
  VALID_ENDINGS,
} from '../types/domain.js';
import { AppError } from '../utils/errors.js';
import type { z } from 'zod';
import type { recordRunSchema, saveGameSchema } from '../validators/schemas.js';

export class GameService {
  constructor(private readonly repo: GameRepository) {}

  async startShiftSession(userId: string, day: number, clientVersion?: string) {
    const session = await this.repo.createShiftSession(userId, day, clientVersion ?? null);
    return {
      shiftSessionId: session.id,
      day: session.day,
      startedAt: session.startedAt,
    };
  }

  async saveGame(userId: string, payload: z.infer<typeof saveGameSchema>) {
    const saved = await this.repo.upsertActiveSave(userId, payload.gameState, {
      encounterCharacterId: payload.encounterCharacterId,
      expectedVersion: payload.expectedVersion,
    });
    return { ok: true, version: saved.version, updatedAt: saved.updatedAt };
  }

  async clearSave(userId: string) {
    await this.repo.deleteActiveSave(userId);
    return { ok: true };
  }

  async recordRun(
    userId: string,
    payload: z.infer<typeof recordRunSchema>
  ): Promise<{ account: HydratedAccount; isNewEnding: boolean; verified: boolean }> {
    if (!RANK_ORDER.includes(payload.rankId as RankId)) {
      throw new AppError(400, 'INVALID_RANK', `Unknown rankId: ${payload.rankId}`);
    }
    if (!VALID_ENDINGS.includes(payload.endingId as (typeof VALID_ENDINGS)[number])) {
      throw new AppError(400, 'INVALID_ENDING', `Unknown endingId: ${payload.endingId}`);
    }

    const rankId = payload.rankId as RankId;
    const careerXp = payload.careerXp ?? 0;
    const currentSalary = payload.currentSalary ?? RANK_BASE_SALARY[rankId];
    const wallet = payload.wallet ?? 0;

    // Server-authoritative anti-cheat sanity bounds
    const maxPlausibleXp = payload.daysSurvived * 400 + 600;
    const maxPlausibleDecisions = payload.daysSurvived * 200 + 100;
    const maxPlausibleSalary = Math.round(RANK_BASE_SALARY[rankId] * 2.2);
    const maxPlausibleWallet = payload.daysSurvived * 120_000_000 + 20_000_000;

    if (
      careerXp > maxPlausibleXp ||
      payload.decisionsCount > maxPlausibleDecisions ||
      currentSalary > maxPlausibleSalary ||
      wallet > maxPlausibleWallet
    ) {
      throw new AppError(
        422,
        'ANTI_CHEAT_REJECTED',
        'Submitted run metrics exceed plausible gameplay bounds'
      );
    }

    let verified = false;
    if (payload.shiftSessionId) {
      const session = await this.repo.findShiftSessionById(payload.shiftSessionId);
      if (!session || session.userId !== userId) {
        throw new AppError(404, 'SHIFT_SESSION_NOT_FOUND', 'Shift session not found');
      }
      if (session.status !== 'active') {
        throw new AppError(
          409,
          'SHIFT_SESSION_ALREADY_USED',
          'Shift session has already been finalized'
        );
      }
      verified = true;
    }

    const result = await this.repo.recordRunTransaction({
      runId: crypto.randomUUID(),
      userId,
      shiftSessionId: payload.shiftSessionId ?? null,
      daysSurvived: payload.daysSurvived,
      rankId,
      endingId: payload.endingId,
      decisionsCount: payload.decisionsCount,
      finalStats: payload.finalStats,
      reviveUsed: Boolean(payload.reviveUsed),
      careerXp,
      currentSalary,
      wallet,
      verified,
    });

    return { ...result, verified };
  }

  async listRuns(
    userId: string,
    limit: number,
    offset: number
  ): Promise<{ runs: RunRecord[]; pagination: { limit: number; offset: number; total: number } }> {
    const { runs, total } = await this.repo.listUserRuns(userId, limit, offset);
    return { runs, pagination: { limit, offset, total } };
  }

  async getLeaderboard(params: {
    limit: number;
    offset: number;
    department?: DepartmentId;
  }): Promise<{
    leaderboard: LeaderboardEntry[];
    pagination: { limit: number; offset: number; total: number };
  }> {
    const { entries, total } = await this.repo.getLeaderboard(params);
    return {
      leaderboard: entries,
      pagination: { limit: params.limit, offset: params.offset, total },
    };
  }
}
