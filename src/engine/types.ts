export type StatKey = 'kpi' | 'sanity' | 'boss' | 'team';

export type Stats = Record<StatKey, number>;

export type Language = 'vi' | 'en';

export interface LocalizedText {
  vi: string;
  en: string;
}

export type CharacterId =
  | 'boss_minh'
  | 'hr_lan'
  | 'lead_tuan'
  | 'peer_linh'
  | 'intern_nam'
  | 'client_bao'
  | 'finance_mai'
  | 'guard_hung';

export type DepartmentId =
  | 'engineering'
  | 'product'
  | 'design'
  | 'marketing'
  | 'finance';

export interface PlayerAvatarConfig {
  genderStyle: 'classic' | 'long' | 'bob' | 'spiky' | 'bun';
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  bgColor: string;
  glasses: boolean;
  accessory: 'none' | 'headphones' | 'lanyard' | 'coffee';
}

export type CharacterEncounters = Partial<Record<CharacterId, number>>;

export interface CardChoice {
  label: LocalizedText;
  effects: Partial<Stats>;
  setFlags?: string[];
  clearFlags?: string[];
  queuedCardId?: string;
  response?: LocalizedText;
}

export interface StatCondition {
  stat: StatKey;
  min?: number;
  max?: number;
}

export interface GameCard {
  id: string;
  characterId: CharacterId;
  channel: LocalizedText;
  prompt: LocalizedText;
  left: CardChoice;
  right: CardChoice;
  minDay?: number;
  maxDay?: number;
  requiredFlags?: string[];
  excludedFlags?: string[];
  statCondition?: StatCondition;
  weight?: number;
  oneTime?: boolean;
}

export type EndingId =
  | 'kpi_low'
  | 'kpi_high'
  | 'sanity_low'
  | 'sanity_high'
  | 'boss_low'
  | 'boss_high'
  | 'team_low'
  | 'team_high';

export interface PowerUps {
  coffee: number;
  undo: number;
  insight: number;
}

export interface GameSnapshot {
  day: number;
  stats: Stats;
  flags: string[];
  seenCardIds: string[];
  recentCardIds: string[];
  queuedCardId: string | null;
  currentCard: GameCard;
  decisionsCount: number;
}

export interface GameState {
  day: number;
  stats: Stats;
  flags: string[];
  seenCardIds: string[];
  recentCardIds: string[];
  queuedCardId: string | null;
  currentCard: GameCard;
  gameOver: EndingId | null;
  reviveUsed: boolean;
  powerUps: PowerUps;
  insightActive: boolean;
  lastDeltas: Partial<Stats> | null;
  lastResponse: LocalizedText | null;
  previousSnapshot: GameSnapshot | null;
  decisionsCount: number;
}

export type UpgradeId =
  | 'keyboard'
  | 'sneakers'
  | 'chair'
  | 'privacy_screen'
  | 'cold_brew';

export type UpgradesState = Record<UpgradeId, number>;

export interface PersistedProgress {
  bestDays: number;
  highestRankId: string;
  unlockedEndings: EndingId[];
  totalRuns: number;
  language: Language;
  soundEnabled: boolean;
  displayName: string;
  department: DepartmentId;
  avatarConfig: PlayerAvatarConfig;
  encounters: CharacterEncounters;
  careerXp?: number;
  currentSalary?: number;
  wallet?: number;
  upgrades?: UpgradesState;
}

export interface RunRecord {
  id: string;
  daysSurvived: number;
  rankId: string;
  endingId: EndingId;
  decisionsCount: number;
  finalStats: Stats;
  reviveUsed: boolean;
  createdAt: string;
}

export interface AccountProfile {
  displayName: string;
  department: DepartmentId;
  avatarConfig: PlayerAvatarConfig;
  bestDays: number;
  highestRankId: string;
  totalRuns: number;
  totalDecisions: number;
  careerXp?: number;
  currentSalary?: number;
  wallet?: number;
  language: Language;
  soundEnabled: boolean;
  updatedAt: string;
}

export interface AccountPayload {
  user: {
    id: string;
    username: string;
    email: string;
    createdAt: string;
    lastLoginAt: string | null;
  };
  profile: AccountProfile;
  unlockedEndings: EndingId[];
  encounters: CharacterEncounters;
  entitlements?: string[];
  activeSave: GameState | null;
  activeSaveVersion?: number;
  recentRuns: RunRecord[];
}

export interface RemoteConfig {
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
    title: LocalizedText;
    body: LocalizedText;
    severity: 'info' | 'warning';
  }>;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName: string;
  department: DepartmentId;
  avatarConfig: PlayerAvatarConfig;
  bestDays: number;
  highestRankId: string;
  totalRuns: number;
  careerXp?: number;
  currentSalary?: number;
  endingsCount: number;
}
