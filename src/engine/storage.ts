import {
  AccountPayload,
  CharacterEncounters,
  DepartmentId,
  EndingId,
  GameState,
  PersistedProgress,
  PlayerAvatarConfig,
} from './types';

const STORAGE_KEY = 'office_survivor_progress_v1';
const LOCAL_SAVE_KEY = 'office_survivor_active_save_v1';

export const DEFAULT_AVATAR_CONFIG: PlayerAvatarConfig = {
  genderStyle: 'classic',
  skinTone: '#f4c7a1',
  hairColor: '#1e293b',
  outfitColor: '#6366f1',
  bgColor: '#1e1b4b',
  glasses: false,
  accessory: 'lanyard',
};

export const DEFAULT_PROGRESS: PersistedProgress = {
  bestDays: 0,
  highestRankId: 'intern',
  unlockedEndings: [],
  totalRuns: 0,
  language: 'vi',
  soundEnabled: true,
  displayName: 'Thực tập sinh',
  department: 'engineering',
  avatarConfig: { ...DEFAULT_AVATAR_CONFIG },
  encounters: {},
};

const VALID_DEPARTMENTS: DepartmentId[] = [
  'engineering',
  'product',
  'design',
  'marketing',
  'finance',
];

export function loadProgress(): PersistedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, avatarConfig: { ...DEFAULT_AVATAR_CONFIG }, encounters: {} };
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    return {
      bestDays: typeof parsed.bestDays === 'number' ? parsed.bestDays : 0,
      highestRankId: typeof parsed.highestRankId === 'string' ? parsed.highestRankId : 'intern',
      unlockedEndings: Array.isArray(parsed.unlockedEndings)
        ? (parsed.unlockedEndings as EndingId[])
        : [],
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
      language: parsed.language === 'en' ? 'en' : 'vi',
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim().length > 0
          ? parsed.displayName
          : DEFAULT_PROGRESS.displayName,
      department: VALID_DEPARTMENTS.includes(parsed.department as DepartmentId)
        ? (parsed.department as DepartmentId)
        : 'engineering',
      avatarConfig:
        parsed.avatarConfig && typeof parsed.avatarConfig === 'object'
          ? { ...DEFAULT_AVATAR_CONFIG, ...parsed.avatarConfig }
          : { ...DEFAULT_AVATAR_CONFIG },
      encounters:
        parsed.encounters && typeof parsed.encounters === 'object'
          ? (parsed.encounters as CharacterEncounters)
          : {},
      careerXp: typeof parsed.careerXp === 'number' ? parsed.careerXp : 0,
      currentSalary: typeof parsed.currentSalary === 'number' ? parsed.currentSalary : 6_000_000,
      wallet: typeof parsed.wallet === 'number' ? parsed.wallet : 0,
      upgrades:
        parsed.upgrades && typeof parsed.upgrades === 'object'
          ? parsed.upgrades
          : undefined,
    };
  } catch {
    return { ...DEFAULT_PROGRESS, avatarConfig: { ...DEFAULT_AVATAR_CONFIG }, encounters: {} };
  }
}

export function saveProgress(progress: PersistedProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadLocalActiveSave(): GameState | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.currentCard || !parsed.stats) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalActiveSave(state: GameState | null): void {
  try {
    if (!state || state.gameOver) {
      window.localStorage.removeItem(LOCAL_SAVE_KEY);
    } else {
      window.localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage errors
  }
}

export function mergeAccountIntoProgress(
  account: AccountPayload,
  current: PersistedProgress
): PersistedProgress {
  return {
    ...current,
    bestDays: account.profile.bestDays,
    highestRankId: account.profile.highestRankId,
    unlockedEndings: account.unlockedEndings,
    totalRuns: account.profile.totalRuns,
    language: account.profile.language,
    soundEnabled: account.profile.soundEnabled,
    displayName: account.profile.displayName,
    department: account.profile.department,
    avatarConfig: account.profile.avatarConfig,
    encounters: account.encounters,
    careerXp: account.profile.careerXp ?? current.careerXp ?? 0,
    currentSalary: account.profile.currentSalary ?? current.currentSalary ?? 6_000_000,
    wallet: account.profile.wallet ?? current.wallet ?? 0,
  };
}
