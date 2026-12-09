import {
  AccountPayload,
  AccountProfile,
  CharacterId,
  DepartmentId,
  EndingId,
  GameState,
  Language,
  LeaderboardEntry,
  PersistedProgress,
  PlayerAvatarConfig,
  RemoteConfig,
  Stats,
} from '../engine/types';

const LEGACY_TOKEN_KEY = 'office_survivor_jwt_v1';
const ACCESS_TOKEN_KEY = 'office_survivor_access_v2';
const REFRESH_TOKEN_KEY = 'office_survivor_refresh_v2';
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getAuthToken(): string | null {
  try {
    return (
      window.localStorage.getItem(ACCESS_TOKEN_KEY) ??
      window.localStorage.getItem(LEGACY_TOKEN_KEY)
    );
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthTokens(accessToken: string | null, refreshToken?: string | null): void {
  try {
    window.localStorage.removeItem(LEGACY_TOKEN_KEY);
    if (accessToken) {
      window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    } else {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    }
    if (refreshToken !== undefined) {
      if (refreshToken) {
        window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      } else {
        window.localStorage.removeItem(REFRESH_TOKEN_KEY);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

let refreshInFlight: Promise<boolean> | null = null;

async function tryRefreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;

  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        setAuthTokens(null, null);
        return false;
      }
      const data = (await res.json()) as {
        accessToken?: string;
        token?: string;
        refreshToken?: string;
      };
      const nextAccess = data.accessToken ?? data.token ?? null;
      if (!nextAccess || !data.refreshToken) {
        setAuthTokens(null, null);
        return false;
      }
      setAuthTokens(nextAccess, data.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  withAuth = false,
  allowRetry = true
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (withAuth) {
    const token = getAuthToken();
    if (!token) {
      throw new ApiError('Not authenticated', 401, 'NO_TOKEN');
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && withAuth && allowRetry) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      return request<T>(path, options, withAuth, false);
    }
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      payload?.error || `Request failed (${res.status})`,
      res.status,
      payload?.code || 'API_ERROR'
    );
  }
  return payload as T;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  displayName?: string;
  department?: DepartmentId;
  avatarConfig?: PlayerAvatarConfig;
  guestProgress?: Partial<PersistedProgress>;
}

export interface AuthResponse {
  token: string;
  accessToken?: string;
  refreshToken?: string;
  account: AccountPayload;
}

export async function register(input: RegisterPayload): Promise<AuthResponse> {
  const data = await request<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setAuthTokens(data.accessToken ?? data.token, data.refreshToken ?? null);
  return data;
}

export async function login(identifier: string, password: string): Promise<AuthResponse> {
  const data = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  setAuthTokens(data.accessToken ?? data.token, data.refreshToken ?? null);
  return data;
}

export async function logout(): Promise<void> {
  const refreshToken = getRefreshToken();
  if (getAuthToken()) {
    await request<{ ok: boolean }>(
      '/api/auth/logout',
      {
        method: 'POST',
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      },
      true,
      false
    ).catch(() => {});
  }
  setAuthTokens(null, null);
}

export async function logoutAll(): Promise<void> {
  if (getAuthToken()) {
    await request<{ ok: boolean }>(
      '/api/auth/logout-all',
      { method: 'POST', body: '{}' },
      true
    ).catch(() => {});
  }
  setAuthTokens(null, null);
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const data = await request<{
    ok: boolean;
    accessToken?: string;
    token?: string;
    refreshToken?: string;
  }>(
    '/api/auth/password',
    {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    },
    true
  );
  if (data.accessToken || data.token) {
    setAuthTokens(data.accessToken ?? data.token ?? null, data.refreshToken ?? null);
  }
}

export async function deleteAccount(password: string): Promise<void> {
  await request<{ ok: boolean; deletedAt: string }>(
    '/api/auth/account',
    {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    },
    true
  );
  setAuthTokens(null, null);
}

export async function fetchMe(): Promise<AccountPayload> {
  const data = await request<{ account: AccountPayload }>(
    '/api/auth/me',
    { method: 'GET' },
    true
  );
  return data.account;
}

export async function updateProfile(input: {
  displayName?: string;
  department?: DepartmentId;
  avatarConfig?: PlayerAvatarConfig;
  language?: Language;
  soundEnabled?: boolean;
}): Promise<AccountProfile> {
  const data = await request<{ profile: AccountProfile }>(
    '/api/profile',
    {
      method: 'PUT',
      body: JSON.stringify(input),
    },
    true
  );
  return data.profile;
}

export async function startShiftSession(
  day: number,
  clientVersion = '0.2.0'
): Promise<{ shiftSessionId: string; day: number; startedAt: string }> {
  return request<{ shiftSessionId: string; day: number; startedAt: string }>(
    '/api/game/sessions/start',
    {
      method: 'POST',
      body: JSON.stringify({ day, clientVersion }),
    },
    true
  );
}

export async function saveActiveGame(
  gameState: GameState,
  encounterCharacterId?: CharacterId
): Promise<void> {
  await request<{ ok: boolean }>(
    '/api/game/save',
    {
      method: 'PUT',
      body: JSON.stringify({ gameState, encounterCharacterId }),
    },
    true
  );
}

export async function clearActiveGame(): Promise<void> {
  await request<{ ok: boolean }>(
    '/api/game/save',
    { method: 'DELETE' },
    true
  );
}

export async function recordRun(input: {
  shiftSessionId?: string;
  daysSurvived: number;
  rankId: string;
  endingId: EndingId;
  decisionsCount: number;
  finalStats: Stats;
  reviveUsed: boolean;
  careerXp?: number;
  currentSalary?: number;
  wallet?: number;
}): Promise<{ account: AccountPayload; isNewEnding: boolean; verified?: boolean }> {
  return request<{ account: AccountPayload; isNewEnding: boolean; verified?: boolean }>(
    '/api/game/runs',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true
  );
}

export async function fetchLeaderboard(params?: {
  limit?: number;
  offset?: number;
  department?: DepartmentId;
}): Promise<LeaderboardEntry[]> {
  const qs = new URLSearchParams();
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.offset) qs.set('offset', String(params.offset));
  if (params?.department) qs.set('department', params.department);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const data = await request<{ leaderboard: LeaderboardEntry[] }>(
    `/api/leaderboard${suffix}`,
    { method: 'GET' }
  );
  return data.leaderboard;
}

export async function fetchEntitlements(): Promise<string[]> {
  const data = await request<{ entitlements: string[] }>(
    '/api/store/entitlements',
    { method: 'GET' },
    true
  );
  return data.entitlements;
}

export async function verifyPurchase(input: {
  platform: 'google_play' | 'web';
  productId: 'remove_ads' | 'pack_corporate' | 'pack_agency' | 'bundle_all';
  purchaseToken: string;
  orderId?: string;
}): Promise<{ ok: boolean; entitlements: string[] }> {
  return request<{ ok: boolean; entitlements: string[] }>(
    '/api/store/verify-purchase',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    true
  );
}

export async function fetchRemoteConfig(): Promise<RemoteConfig> {
  return request<RemoteConfig>('/api/config', { method: 'GET' });
}
