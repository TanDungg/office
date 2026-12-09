export const RANK_ORDER = [
  'intern',
  'junior',
  'senior',
  'lead',
  'manager',
  'director',
] as const;

export type RankId = (typeof RANK_ORDER)[number];

export const RANK_BASE_SALARY: Record<RankId, number> = {
  intern: 6_000_000,
  junior: 14_000_000,
  senior: 26_000_000,
  lead: 42_000_000,
  manager: 65_000_000,
  director: 110_000_000,
};

export const VALID_ENDINGS = [
  'kpi_low',
  'kpi_high',
  'sanity_low',
  'sanity_high',
  'boss_low',
  'boss_high',
  'team_low',
  'team_high',
] as const;

export type EndingId = (typeof VALID_ENDINGS)[number];

export const VALID_DEPARTMENTS = [
  'engineering',
  'product',
  'design',
  'marketing',
  'finance',
] as const;

export type DepartmentId = (typeof VALID_DEPARTMENTS)[number];

export interface AvatarConfig {
  genderStyle: 'classic' | 'long' | 'bob' | 'spiky' | 'bun';
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  bgColor: string;
  glasses: boolean;
  accessory: 'none' | 'headphones' | 'lanyard' | 'coffee';
}

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  genderStyle: 'classic',
  skinTone: '#f4c7a1',
  hairColor: '#1e293b',
  outfitColor: '#6366f1',
  bgColor: '#1e1b4b',
  glasses: false,
  accessory: 'lanyard',
};

export interface StoreProduct {
  id: 'remove_ads' | 'pack_corporate' | 'pack_agency' | 'bundle_all';
  title: { vi: string; en: string };
  description: { vi: string; en: string };
  priceVnd: number;
  grants: string[];
}

export const STORE_CATALOG: Record<StoreProduct['id'], StoreProduct> = {
  remove_ads: {
    id: 'remove_ads',
    title: { vi: 'Gỡ Quảng Cáo Vĩnh Viễn', en: 'Remove Ads Forever' },
    description: {
      vi: 'Chơi mượt không quảng cáo xen kẽ & nhận hồi sinh miễn phí mỗi ca.',
      en: 'Ad-free shifts and instant revive once per run.',
    },
    priceVnd: 49_000,
    grants: ['remove_ads'],
  },
  pack_corporate: {
    id: 'pack_corporate',
    title: { vi: 'Gói Tập Đoàn Đa Quốc Gia', en: 'Corporate Pack' },
    description: {
      vi: 'Mở khóa kịch bản Corporate, thử thách Sếp Tổng & trang phục đặc biệt.',
      en: 'Unlocks Corporate scenarios, executive reviews & exclusive badge.',
    },
    priceVnd: 69_000,
    grants: ['pack_corporate'],
  },
  pack_agency: {
    id: 'pack_agency',
    title: { vi: 'Gói Agency Chạy Deadline', en: 'Agency Crunch Pack' },
    description: {
      vi: 'Mở khóa kịch bản Agency 100% deadline và mini-game Pitching.',
      en: 'Unlocks Agency crunch events and client pitch missions.',
    },
    priceVnd: 69_000,
    grants: ['pack_agency'],
  },
  bundle_all: {
    id: 'bundle_all',
    title: { vi: 'Combo Trọn Bộ Công Sở', en: 'All-In-One Office Bundle' },
    description: {
      vi: 'Bao gồm Gỡ Quảng Cáo + tất cả DLC Packs.',
      en: 'Includes Remove Ads + all DLC scenario packs.',
    },
    priceVnd: 129_000,
    grants: ['bundle_all', 'remove_ads', 'pack_corporate', 'pack_agency'],
  },
};

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface ProfileRecord {
  userId: string;
  displayName: string;
  department: DepartmentId;
  avatarConfig: AvatarConfig;
  bestDays: number;
  highestRankId: string;
  totalRuns: number;
  totalDecisions: number;
  careerXp: number;
  currentSalary: number;
  wallet: number;
  language: 'vi' | 'en';
  soundEnabled: boolean;
  updatedAt: string;
}

export interface ShiftSessionRecord {
  id: string;
  userId: string;
  day: number;
  status: 'active' | 'completed' | 'abandoned';
  clientVersion: string | null;
  startedAt: string;
  endedAt: string | null;
}

export interface RunRecord {
  id: string;
  shiftSessionId?: string | null;
  daysSurvived: number;
  rankId: string;
  endingId: string;
  decisionsCount: number;
  finalStats: {
    kpi: number;
    sanity: number;
    boss: number;
    team: number;
  };
  reviveUsed: boolean;
  careerXp: number;
  currentSalary: number;
  wallet: number;
  verified: boolean;
  createdAt: string;
}

export interface EntitlementRecord {
  id: string;
  userId: string;
  productId: string;
  source: string;
  grantedAt: string;
  expiresAt: string | null;
}

export interface IapReceiptRecord {
  id: string;
  userId: string;
  platform: string;
  productId: string;
  purchaseTokenHash: string;
  orderId: string | null;
  status: string;
  rawPayload: Record<string, unknown>;
  verifiedAt: string;
  createdAt: string;
}

export interface HydratedAccount {
  user: {
    id: string;
    username: string;
    email: string;
    createdAt: string;
    lastLoginAt: string | null;
  };
  profile: {
    displayName: string;
    department: DepartmentId;
    avatarConfig: AvatarConfig;
    bestDays: number;
    highestRankId: string;
    totalRuns: number;
    totalDecisions: number;
    careerXp: number;
    currentSalary: number;
    wallet: number;
    language: 'vi' | 'en';
    soundEnabled: boolean;
    updatedAt: string;
  };
  unlockedEndings: string[];
  encounters: Record<string, number>;
  entitlements: string[];
  activeSave: Record<string, unknown> | null;
  activeSaveVersion?: number;
  recentRuns: RunRecord[];
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName: string;
  department: string;
  avatarConfig: AvatarConfig;
  bestDays: number;
  highestRankId: string;
  totalRuns: number;
  careerXp: number;
  currentSalary: number;
  endingsCount: number;
}

export interface RemoteConfigPayload {
  minClientVersion: string;
  latestVersion: string;
  maintenanceMode: boolean;
  featureFlags: {
    enableLeaderboards: boolean;
    enableIapStore: boolean;
    enableCloudSave: boolean;
    enableFirstPersonRoam: boolean;
  };
  balance: {
    shiftDurationSeconds: number;
    xpMultiplier: number;
    salaryMultiplier: number;
  };
  announcements: Array<{
    id: string;
    title: { vi: string; en: string };
    body: { vi: string; en: string };
    severity: 'info' | 'warning';
  }>;
}

export function pickHigherRank(a: string, b: string): string {
  const idxA = RANK_ORDER.indexOf(a as RankId);
  const idxB = RANK_ORDER.indexOf(b as RankId);
  if (idxB > idxA) return b;
  return idxA >= 0 ? a : 'intern';
}
