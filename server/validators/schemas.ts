import { z } from 'zod';
import { RANK_ORDER, VALID_DEPARTMENTS, VALID_ENDINGS } from '../types/domain.js';

export const avatarConfigSchema = z.object({
  genderStyle: z.enum(['classic', 'long', 'bob', 'spiky', 'bun']),
  skinTone: z.string().min(4).max(20),
  hairColor: z.string().min(4).max(20),
  outfitColor: z.string().min(4).max(20),
  bgColor: z.string().min(4).max(20),
  glasses: z.boolean(),
  accessory: z.enum(['none', 'headphones', 'lanyard', 'coffee']),
});

export const departmentSchema = z.enum(VALID_DEPARTMENTS);
export const rankSchema = z.enum(RANK_ORDER);
export const endingSchema = z.enum(VALID_ENDINGS);

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores'),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(100),
  displayName: z.string().trim().min(1).max(32).optional(),
  department: departmentSchema.optional(),
  avatarConfig: avatarConfigSchema.optional(),
  guestProgress: z
    .object({
      bestDays: z.number().int().min(0).max(9999).optional(),
      highestRankId: z.string().optional(),
      unlockedEndings: z.array(z.string()).optional(),
      totalRuns: z.number().int().min(0).max(99999).optional(),
      encounters: z.record(z.string(), z.number().int().min(0)).optional(),
      language: z.enum(['vi', 'en']).optional(),
      soundEnabled: z.boolean().optional(),
    })
    .optional(),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1).max(120),
  password: z.string().min(1).max(100),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20).max(512),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(20).max(512).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(100),
  newPassword: z.string().min(6).max(100),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1).max(100),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(32).optional(),
  department: departmentSchema.optional(),
  avatarConfig: avatarConfigSchema.optional(),
  language: z.enum(['vi', 'en']).optional(),
  soundEnabled: z.boolean().optional(),
});

export const startShiftSchema = z.object({
  day: z.number().int().min(1).max(9999).default(1),
  clientVersion: z.string().trim().min(1).max(32).optional(),
});

export const saveGameSchema = z.object({
  gameState: z.record(z.string(), z.unknown()),
  encounterCharacterId: z.string().min(1).max(40).optional(),
  expectedVersion: z.number().int().min(1).optional(),
});

export const recordRunSchema = z.object({
  shiftSessionId: z.string().uuid().optional(),
  daysSurvived: z.number().int().min(1).max(9999),
  rankId: z.string().min(1).max(32),
  endingId: z.string().min(1).max(32),
  decisionsCount: z.number().int().min(0).max(999999),
  finalStats: z.object({
    kpi: z.number().min(0).max(100),
    sanity: z.number().min(0).max(100),
    boss: z.number().min(0).max(100),
    team: z.number().min(0).max(100),
  }),
  reviveUsed: z.boolean().optional(),
  careerXp: z.number().int().min(0).max(100_000_000).optional(),
  currentSalary: z.number().int().min(0).max(10_000_000_000).optional(),
  wallet: z.number().int().min(0).max(10_000_000_000).optional(),
});

export const leaderboardQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
  department: departmentSchema.optional(),
});

export const runsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
});

export const verifyPurchaseSchema = z.object({
  platform: z.enum(['google_play', 'web']).default('google_play'),
  productId: z.enum(['remove_ads', 'pack_corporate', 'pack_agency', 'bundle_all']),
  purchaseToken: z.string().trim().min(1).max(1024),
  orderId: z.string().trim().min(1).max(128).optional(),
});
