import type {
  AvatarConfig,
  DepartmentId,
  HydratedAccount,
  IapReceiptRecord,
  LeaderboardEntry,
  RunRecord,
  SessionRecord,
  ShiftSessionRecord,
  UserRecord,
} from '../types/domain.js';

export interface CreateUserInput {
  userId: string;
  username: string;
  email: string;
  passwordHash: string;
  displayName: string;
  department: DepartmentId;
  avatarConfig: AvatarConfig;
  language: 'vi' | 'en';
  soundEnabled: boolean;
}

export interface CreateSessionInput {
  id: string;
  userId: string;
  tokenHash: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: string;
}

export interface UpdateProfileInput {
  displayName?: string;
  department?: DepartmentId;
  avatarConfig?: AvatarConfig;
  language?: 'vi' | 'en';
  soundEnabled?: boolean;
}

export interface RecordRunInput {
  runId: string;
  userId: string;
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
}

export interface RecordPurchaseInput {
  receiptId: string;
  userId: string;
  platform: 'google_play' | 'web';
  productId: string;
  purchaseTokenHash: string;
  orderId: string | null;
  status: string;
  rawPayload: Record<string, unknown>;
  grantProductIds: string[];
}

export interface GameRepository {
  readonly driverName: 'postgres' | 'sqlite';

  ping(): Promise<boolean>;
  close(): Promise<void>;

  findUserById(userId: string): Promise<UserRecord | null>;
  findUserByIdentifier(identifier: string): Promise<UserRecord | null>;
  findUserConflict(
    username: string,
    email: string
  ): Promise<{ id: string; username: string; email: string } | null>;
  createUserWithProfile(input: CreateUserInput): Promise<void>;
  updateUserLastLogin(userId: string): Promise<void>;
  updateUserPasswordAndRevokeSessions(userId: string, newPasswordHash: string): Promise<void>;
  deleteUserAccount(userId: string): Promise<boolean>;

  createSession(input: CreateSessionInput): Promise<SessionRecord>;
  findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
  revokeSessionById(sessionId: string): Promise<void>;
  revokeSessionByTokenHash(userId: string, tokenHash: string): Promise<void>;
  revokeAllUserSessions(userId: string): Promise<void>;

  hydrateAccount(userId: string): Promise<HydratedAccount | null>;
  updateProfile(userId: string, updates: UpdateProfileInput): Promise<HydratedAccount['profile'] | null>;

  upsertActiveSave(
    userId: string,
    gameState: Record<string, unknown>,
    options?: { encounterCharacterId?: string; expectedVersion?: number }
  ): Promise<{ version: number; updatedAt: string }>;
  deleteActiveSave(userId: string): Promise<void>;

  createShiftSession(
    userId: string,
    day: number,
    clientVersion?: string | null
  ): Promise<ShiftSessionRecord>;
  findShiftSessionById(sessionId: string): Promise<ShiftSessionRecord | null>;

  recordRunTransaction(
    input: RecordRunInput
  ): Promise<{ account: HydratedAccount; isNewEnding: boolean }>;
  listUserRuns(
    userId: string,
    limit: number,
    offset: number
  ): Promise<{ runs: RunRecord[]; total: number }>;

  getLeaderboard(params: {
    limit: number;
    offset: number;
    department?: DepartmentId;
  }): Promise<{ entries: LeaderboardEntry[]; total: number }>;

  listUserEntitlements(userId: string): Promise<string[]>;
  findReceiptByTokenHash(purchaseTokenHash: string): Promise<IapReceiptRecord | null>;
  recordReceiptAndGrantEntitlements(input: RecordPurchaseInput): Promise<string[]>;

  getRemoteConfigOverrides(): Promise<Record<string, unknown>>;
}
