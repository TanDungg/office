import type { GameRepository } from '../repositories/GameRepository.js';
import type { RemoteConfigPayload } from '../types/domain.js';

const DEFAULT_REMOTE_CONFIG: RemoteConfigPayload = {
  minClientVersion: '0.1.0',
  latestVersion: '0.2.0',
  maintenanceMode: false,
  featureFlags: {
    enableLeaderboards: true,
    enableIapStore: true,
    enableCloudSave: true,
    enableFirstPersonRoam: true,
  },
  balance: {
    shiftDurationSeconds: 110,
    xpMultiplier: 1.0,
    salaryMultiplier: 1.0,
  },
  announcements: [
    {
      id: 'launch_season_1',
      title: {
        vi: 'Mùa 1: Sống Sót Qua Quý IV!',
        en: 'Season 1: Survive Q4 Crunch!',
      },
      body: {
        vi: 'Leo tháp chức vụ từ Thực Tập Sinh lên Giám Đốc để ghi danh BXH công ty.',
        en: 'Climb from Intern to Director and claim the top spot on the company leaderboard.',
      },
      severity: 'info',
    },
  ],
};

export class ConfigService {
  constructor(private readonly repo: GameRepository) {}

  async getRemoteConfig(): Promise<RemoteConfigPayload> {
    const overrides = await this.repo.getRemoteConfigOverrides();
    return {
      ...DEFAULT_REMOTE_CONFIG,
      ...(typeof overrides.minClientVersion === 'string'
        ? { minClientVersion: overrides.minClientVersion }
        : {}),
      ...(typeof overrides.latestVersion === 'string'
        ? { latestVersion: overrides.latestVersion }
        : {}),
      ...(typeof overrides.maintenanceMode === 'boolean'
        ? { maintenanceMode: overrides.maintenanceMode }
        : {}),
      featureFlags: {
        ...DEFAULT_REMOTE_CONFIG.featureFlags,
        ...((overrides.featureFlags as Partial<RemoteConfigPayload['featureFlags']>) ?? {}),
      },
      balance: {
        ...DEFAULT_REMOTE_CONFIG.balance,
        ...((overrides.balance as Partial<RemoteConfigPayload['balance']>) ?? {}),
      },
      announcements: Array.isArray(overrides.announcements)
        ? (overrides.announcements as RemoteConfigPayload['announcements'])
        : DEFAULT_REMOTE_CONFIG.announcements,
    };
  }
}
