import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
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

function safeParseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export class SqliteGameRepository implements GameRepository {
  readonly driverName = 'sqlite' as const;
  private readonly db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }

    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        last_login_at TEXT,
        updated_at TEXT
      );

      CREATE TABLE IF NOT EXISTS user_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        user_agent TEXT,
        ip_address TEXT,
        expires_at TEXT NOT NULL,
        revoked_at TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id);

      CREATE TABLE IF NOT EXISTS player_profiles (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        display_name TEXT NOT NULL,
        department TEXT NOT NULL DEFAULT 'engineering',
        avatar_config_json TEXT NOT NULL,
        best_days INTEGER NOT NULL DEFAULT 0,
        highest_rank_id TEXT NOT NULL DEFAULT 'intern',
        total_runs INTEGER NOT NULL DEFAULT 0,
        total_decisions INTEGER NOT NULL DEFAULT 0,
        career_xp INTEGER NOT NULL DEFAULT 0,
        current_salary INTEGER NOT NULL DEFAULT 6000000,
        wallet INTEGER NOT NULL DEFAULT 0,
        language TEXT NOT NULL DEFAULT 'vi',
        sound_enabled INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS unlocked_endings (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        ending_id TEXT NOT NULL,
        unlocked_at TEXT NOT NULL,
        PRIMARY KEY (user_id, ending_id)
      );

      CREATE TABLE IF NOT EXISTS character_encounters (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        character_id TEXT NOT NULL,
        encounter_count INTEGER NOT NULL DEFAULT 0,
        last_seen_at TEXT NOT NULL,
        PRIMARY KEY (user_id, character_id)
      );

      CREATE TABLE IF NOT EXISTS shift_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        day INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        client_version TEXT,
        started_at TEXT NOT NULL,
        ended_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_shift_sessions_user ON shift_sessions(user_id, status);

      CREATE TABLE IF NOT EXISTS run_history (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        shift_session_id TEXT UNIQUE,
        days_survived INTEGER NOT NULL,
        rank_id TEXT NOT NULL,
        ending_id TEXT NOT NULL,
        decisions_count INTEGER NOT NULL,
        final_kpi INTEGER NOT NULL,
        final_sanity INTEGER NOT NULL,
        final_boss INTEGER NOT NULL,
        final_team INTEGER NOT NULL,
        revive_used INTEGER NOT NULL DEFAULT 0,
        career_xp INTEGER NOT NULL DEFAULT 0,
        current_salary INTEGER NOT NULL DEFAULT 6000000,
        wallet INTEGER NOT NULL DEFAULT 0,
        verified INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_run_history_user ON run_history(user_id, created_at);

      CREATE TABLE IF NOT EXISTS active_saves (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        game_state_json TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS entitlements (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        product_id TEXT NOT NULL,
        source TEXT NOT NULL,
        granted_at TEXT NOT NULL,
        expires_at TEXT,
        UNIQUE(user_id, product_id)
      );

      CREATE TABLE IF NOT EXISTS iap_receipts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        platform TEXT NOT NULL,
        product_id TEXT NOT NULL,
        purchase_token_hash TEXT NOT NULL UNIQUE,
        order_id TEXT,
        status TEXT NOT NULL,
        raw_payload_json TEXT NOT NULL,
        verified_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_iap_receipts_user ON iap_receipts(user_id);

      CREATE TABLE IF NOT EXISTS remote_config (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);

    // Incremental migrations for existing prototype SQLite DB files
    const addColIfMissing = (table: string, col: string, ddl: string) => {
      const cols = this.db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
      if (!cols.some((c) => c.name === col)) {
        this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl};`);
      }
    };

    addColIfMissing('users', 'updated_at', 'updated_at TEXT');
    addColIfMissing('player_profiles', 'career_xp', 'career_xp INTEGER NOT NULL DEFAULT 0');
    addColIfMissing(
      'player_profiles',
      'current_salary',
      'current_salary INTEGER NOT NULL DEFAULT 6000000'
    );
    addColIfMissing('player_profiles', 'wallet', 'wallet INTEGER NOT NULL DEFAULT 0');
    addColIfMissing('active_saves', 'version', 'version INTEGER NOT NULL DEFAULT 1');
    addColIfMissing('run_history', 'shift_session_id', 'shift_session_id TEXT');
    addColIfMissing('run_history', 'career_xp', 'career_xp INTEGER NOT NULL DEFAULT 0');
    addColIfMissing(
      'run_history',
      'current_salary',
      'current_salary INTEGER NOT NULL DEFAULT 6000000'
    );
    addColIfMissing('run_history', 'wallet', 'wallet INTEGER NOT NULL DEFAULT 0');
    addColIfMissing('run_history', 'verified', 'verified INTEGER NOT NULL DEFAULT 0');
  }

  async ping(): Promise<boolean> {
    const row = this.db.prepare('SELECT 1 as ok').get() as { ok: number } | undefined;
    return row?.ok === 1;
  }

  async close(): Promise<void> {
    this.db.close();
  }

  async findUserById(userId: string): Promise<UserRecord | null> {
    const row = this.db
      .prepare('SELECT id, username, email, password_hash, created_at, last_login_at FROM users WHERE id = ?')
      .get(userId) as
      | {
          id: string;
          username: string;
          email: string;
          password_hash: string;
          created_at: string;
          last_login_at: string | null;
        }
      | undefined;

    if (!row) return null;
    return {
      id: row.id,
      username: row.username,
      email: row.email,
      passwordHash: row.password_hash,
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
    };
  }

  async findUserByIdentifier(identifier: string): Promise<UserRecord | null> {
    const norm = identifier.toLowerCase();
    const row = this.db
      .prepare(
        'SELECT id, username, email, password_hash, created_at, last_login_at FROM users WHERE lower(username) = ? OR lower(email) = ?'
      )
      .get(norm, norm) as
      | {
          id: string;
          username: string;
          email: string;
          password_hash: string;
          created_at: string;
          last_login_at: string | null;
        }
      | undefined;

    if (!row) return null;
    return {
      id: row.id,
      username: row.username,
      email: row.email,
      passwordHash: row.password_hash,
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
    };
  }

  async findUserConflict(
    username: string,
    email: string
  ): Promise<{ id: string; username: string; email: string } | null> {
    const row = this.db
      .prepare('SELECT id, username, email FROM users WHERE lower(username) = ? OR lower(email) = ?')
      .get(username.toLowerCase(), email.toLowerCase()) as
      | { id: string; username: string; email: string }
      | undefined;
    return row ?? null;
  }

  async createUserWithProfile(input: CreateUserInput): Promise<void> {
    const now = new Date().toISOString();
    try {
      this.db.exec('BEGIN');
      this.db
        .prepare(
          'INSERT INTO users (id, username, email, password_hash, created_at, last_login_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        )
        .run(
          input.userId,
          input.username,
          input.email.toLowerCase(),
          input.passwordHash,
          now,
          now,
          now
        );

      this.db
        .prepare(
          `INSERT INTO player_profiles (
            user_id, display_name, department, avatar_config_json,
            best_days, highest_rank_id, total_runs, total_decisions,
            career_xp, current_salary, wallet,
            language, sound_enabled, updated_at
          ) VALUES (?, ?, ?, ?, 0, 'intern', 0, 0, 0, 6000000, 0, ?, ?, ?)`
        )
        .run(
          input.userId,
          input.displayName,
          input.department,
          JSON.stringify(input.avatarConfig),
          input.language,
          input.soundEnabled ? 1 : 0,
          now
        );
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  async updateUserLastLogin(userId: string): Promise<void> {
    const now = new Date().toISOString();
    this.db.prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?').run(now, now, userId);
  }

  async updateUserPasswordAndRevokeSessions(
    userId: string,
    newPasswordHash: string
  ): Promise<void> {
    const now = new Date().toISOString();
    try {
      this.db.exec('BEGIN');
      this.db
        .prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
        .run(newPasswordHash, now, userId);
      this.db
        .prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
        .run(now, userId);
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  async deleteUserAccount(userId: string): Promise<boolean> {
    const result = this.db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    return Number(result.changes) > 0;
  }

  async createSession(input: CreateSessionInput): Promise<SessionRecord> {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO user_sessions (id, user_id, token_hash, user_agent, ip_address, expires_at, revoked_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`
      )
      .run(
        input.id,
        input.userId,
        input.tokenHash,
        input.userAgent,
        input.ipAddress,
        input.expiresAt,
        now
      );

    return {
      id: input.id,
      userId: input.userId,
      tokenHash: input.tokenHash,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
      expiresAt: input.expiresAt,
      revokedAt: null,
      createdAt: now,
    };
  }

  async findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    const row = this.db
      .prepare(
        'SELECT id, user_id, token_hash, user_agent, ip_address, expires_at, revoked_at, created_at FROM user_sessions WHERE token_hash = ?'
      )
      .get(tokenHash) as
      | {
          id: string;
          user_id: string;
          token_hash: string;
          user_agent: string | null;
          ip_address: string | null;
          expires_at: string;
          revoked_at: string | null;
          created_at: string;
        }
      | undefined;

    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      tokenHash: row.token_hash,
      userAgent: row.user_agent,
      ipAddress: row.ip_address,
      expiresAt: row.expires_at,
      revokedAt: row.revoked_at,
      createdAt: row.created_at,
    };
  }

  async revokeSessionById(sessionId: string): Promise<void> {
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE user_sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
      .run(now, sessionId);
  }

  async revokeSessionByTokenHash(userId: string, tokenHash: string): Promise<void> {
    const now = new Date().toISOString();
    this.db
      .prepare(
        'UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND token_hash = ? AND revoked_at IS NULL'
      )
      .run(now, userId, tokenHash);
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
      .run(now, userId);
  }

  async hydrateAccount(userId: string): Promise<HydratedAccount | null> {
    const userRow = this.db
      .prepare('SELECT id, username, email, created_at, last_login_at FROM users WHERE id = ?')
      .get(userId) as
      | {
          id: string;
          username: string;
          email: string;
          created_at: string;
          last_login_at: string | null;
        }
      | undefined;
    if (!userRow) return null;

    const profileRow = this.db
      .prepare('SELECT * FROM player_profiles WHERE user_id = ?')
      .get(userId) as
      | {
          display_name: string;
          department: DepartmentId;
          avatar_config_json: string;
          best_days: number;
          highest_rank_id: string;
          total_runs: number;
          total_decisions: number;
          career_xp: number;
          current_salary: number;
          wallet: number;
          language: string;
          sound_enabled: number;
          updated_at: string;
        }
      | undefined;
    if (!profileRow) return null;

    const endingsRows = this.db
      .prepare('SELECT ending_id FROM unlocked_endings WHERE user_id = ? ORDER BY unlocked_at ASC')
      .all(userId) as Array<{ ending_id: string }>;

    const encounterRows = this.db
      .prepare('SELECT character_id, encounter_count FROM character_encounters WHERE user_id = ?')
      .all(userId) as Array<{ character_id: string; encounter_count: number }>;

    const entitlementRows = this.db
      .prepare('SELECT product_id FROM entitlements WHERE user_id = ?')
      .all(userId) as Array<{ product_id: string }>;

    const saveRow = this.db
      .prepare('SELECT game_state_json, version FROM active_saves WHERE user_id = ?')
      .get(userId) as { game_state_json: string; version: number } | undefined;

    const runRows = this.db
      .prepare(
        `SELECT id, shift_session_id, days_survived, rank_id, ending_id, decisions_count,
                final_kpi, final_sanity, final_boss, final_team, revive_used,
                career_xp, current_salary, wallet, verified, created_at
         FROM run_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`
      )
      .all(userId) as Array<{
      id: string;
      shift_session_id: string | null;
      days_survived: number;
      rank_id: string;
      ending_id: string;
      decisions_count: number;
      final_kpi: number;
      final_sanity: number;
      final_boss: number;
      final_team: number;
      revive_used: number;
      career_xp: number;
      current_salary: number;
      wallet: number;
      verified: number;
      created_at: string;
    }>;

    const encounters: Record<string, number> = {};
    for (const row of encounterRows) {
      encounters[row.character_id] = row.encounter_count;
    }

    return {
      user: {
        id: userRow.id,
        username: userRow.username,
        email: userRow.email,
        createdAt: userRow.created_at,
        lastLoginAt: userRow.last_login_at,
      },
      profile: {
        displayName: profileRow.display_name,
        department: profileRow.department,
        avatarConfig: safeParseJson(profileRow.avatar_config_json, DEFAULT_AVATAR_CONFIG),
        bestDays: profileRow.best_days,
        highestRankId: profileRow.highest_rank_id,
        totalRuns: profileRow.total_runs,
        totalDecisions: profileRow.total_decisions,
        careerXp: profileRow.career_xp ?? 0,
        currentSalary: profileRow.current_salary ?? 6_000_000,
        wallet: profileRow.wallet ?? 0,
        language: profileRow.language === 'en' ? 'en' : 'vi',
        soundEnabled: Boolean(profileRow.sound_enabled),
        updatedAt: profileRow.updated_at,
      },
      unlockedEndings: endingsRows.map((r) => r.ending_id),
      encounters,
      entitlements: entitlementRows.map((r) => r.product_id),
      activeSave: saveRow
        ? safeParseJson<Record<string, unknown> | null>(saveRow.game_state_json, null)
        : null,
      activeSaveVersion: saveRow?.version ?? undefined,
      recentRuns: runRows.map((r) => ({
        id: r.id,
        shiftSessionId: r.shift_session_id,
        daysSurvived: r.days_survived,
        rankId: r.rank_id,
        endingId: r.ending_id,
        decisionsCount: r.decisions_count,
        finalStats: {
          kpi: r.final_kpi,
          sanity: r.final_sanity,
          boss: r.final_boss,
          team: r.final_team,
        },
        reviveUsed: Boolean(r.revive_used),
        careerXp: r.career_xp ?? 0,
        currentSalary: r.current_salary ?? 6_000_000,
        wallet: r.wallet ?? 0,
        verified: Boolean(r.verified),
        createdAt: r.created_at,
      })),
    };
  }

  async updateProfile(
    userId: string,
    updates: UpdateProfileInput
  ): Promise<HydratedAccount['profile'] | null> {
    const existing = this.db
      .prepare('SELECT * FROM player_profiles WHERE user_id = ?')
      .get(userId) as
      | {
          display_name: string;
          department: string;
          avatar_config_json: string;
          language: string;
          sound_enabled: number;
        }
      | undefined;

    if (!existing) return null;

    const now = new Date().toISOString();
    const nextDisplayName = updates.displayName ?? existing.display_name;
    const nextDepartment = updates.department ?? existing.department;
    const nextAvatarJson = updates.avatarConfig
      ? JSON.stringify(updates.avatarConfig)
      : existing.avatar_config_json;
    const nextLanguage = updates.language ?? existing.language;
    const nextSound =
      updates.soundEnabled !== undefined ? (updates.soundEnabled ? 1 : 0) : existing.sound_enabled;

    this.db
      .prepare(
        `UPDATE player_profiles
         SET display_name = ?, department = ?, avatar_config_json = ?, language = ?, sound_enabled = ?, updated_at = ?
         WHERE user_id = ?`
      )
      .run(
        nextDisplayName,
        nextDepartment,
        nextAvatarJson,
        nextLanguage,
        nextSound,
        now,
        userId
      );

    const account = await this.hydrateAccount(userId);
    return account?.profile ?? null;
  }

  async upsertActiveSave(
    userId: string,
    gameState: Record<string, unknown>,
    options?: { encounterCharacterId?: string; expectedVersion?: number }
  ): Promise<{ version: number; updatedAt: string }> {
    const now = new Date().toISOString();
    const existing = this.db
      .prepare('SELECT version FROM active_saves WHERE user_id = ?')
      .get(userId) as { version: number } | undefined;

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

    try {
      this.db.exec('BEGIN');
      this.db
        .prepare(
          `INSERT INTO active_saves (user_id, game_state_json, version, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             game_state_json = excluded.game_state_json,
             version = excluded.version,
             updated_at = excluded.updated_at`
        )
        .run(userId, JSON.stringify(gameState), nextVersion, now);

      if (options?.encounterCharacterId) {
        this.db
          .prepare(
            `INSERT INTO character_encounters (user_id, character_id, encounter_count, last_seen_at)
             VALUES (?, ?, 1, ?)
             ON CONFLICT(user_id, character_id) DO UPDATE SET
               encounter_count = character_encounters.encounter_count + 1,
               last_seen_at = excluded.last_seen_at`
          )
          .run(userId, options.encounterCharacterId, now);
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return { version: nextVersion, updatedAt: now };
  }

  async deleteActiveSave(userId: string): Promise<void> {
    this.db.prepare('DELETE FROM active_saves WHERE user_id = ?').run(userId);
  }

  async createShiftSession(
    userId: string,
    day: number,
    clientVersion: string | null = null
  ): Promise<ShiftSessionRecord> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO shift_sessions (id, user_id, day, status, client_version, started_at, ended_at)
         VALUES (?, ?, ?, 'active', ?, ?, NULL)`
      )
      .run(id, userId, day, clientVersion, now);

    return {
      id,
      userId,
      day,
      status: 'active',
      clientVersion,
      startedAt: now,
      endedAt: null,
    };
  }

  async findShiftSessionById(sessionId: string): Promise<ShiftSessionRecord | null> {
    const row = this.db
      .prepare(
        'SELECT id, user_id, day, status, client_version, started_at, ended_at FROM shift_sessions WHERE id = ?'
      )
      .get(sessionId) as
      | {
          id: string;
          user_id: string;
          day: number;
          status: 'active' | 'completed' | 'abandoned';
          client_version: string | null;
          started_at: string;
          ended_at: string | null;
        }
      | undefined;
    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      day: row.day,
      status: row.status,
      clientVersion: row.client_version,
      startedAt: row.started_at,
      endedAt: row.ended_at,
    };
  }

  async recordRunTransaction(
    input: RecordRunInput
  ): Promise<{ account: HydratedAccount; isNewEnding: boolean }> {
    const profileRow = this.db
      .prepare(
        'SELECT best_days, highest_rank_id, total_runs, total_decisions, career_xp, current_salary, wallet FROM player_profiles WHERE user_id = ?'
      )
      .get(input.userId) as
      | {
          best_days: number;
          highest_rank_id: string;
          total_runs: number;
          total_decisions: number;
          career_xp: number;
          current_salary: number;
          wallet: number;
        }
      | undefined;

    if (!profileRow) {
      throw new AppError(404, 'NOT_FOUND', 'Profile not found');
    }

    const hadEnding = this.db
      .prepare('SELECT 1 FROM unlocked_endings WHERE user_id = ? AND ending_id = ?')
      .get(input.userId, input.endingId);
    const isNewEnding = !hadEnding;
    const now = new Date().toISOString();

    try {
      this.db.exec('BEGIN');

      if (input.shiftSessionId) {
        this.db
          .prepare(`UPDATE shift_sessions SET status = 'completed', ended_at = ? WHERE id = ?`)
          .run(now, input.shiftSessionId);
      }

      this.db
        .prepare(
          `INSERT INTO run_history (
            id, user_id, shift_session_id, days_survived, rank_id, ending_id, decisions_count,
            final_kpi, final_sanity, final_boss, final_team, revive_used,
            career_xp, current_salary, wallet, verified, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          input.runId,
          input.userId,
          input.shiftSessionId ?? null,
          input.daysSurvived,
          input.rankId,
          input.endingId,
          input.decisionsCount,
          Math.round(input.finalStats.kpi),
          Math.round(input.finalStats.sanity),
          Math.round(input.finalStats.boss),
          Math.round(input.finalStats.team),
          input.reviveUsed ? 1 : 0,
          input.careerXp,
          input.currentSalary,
          input.wallet,
          input.verified ? 1 : 0,
          now
        );

      this.db
        .prepare(
          'INSERT OR IGNORE INTO unlocked_endings (user_id, ending_id, unlocked_at) VALUES (?, ?, ?)'
        )
        .run(input.userId, input.endingId, now);

      const nextBestDays = Math.max(profileRow.best_days, input.daysSurvived);
      const nextHighestRank = pickHigherRank(profileRow.highest_rank_id, input.rankId);
      const nextCareerXp = Math.max(profileRow.career_xp ?? 0, input.careerXp);
      const nextCurrentSalary = Math.max(
        profileRow.current_salary ?? 6_000_000,
        input.currentSalary
      );

      this.db
        .prepare(
          `UPDATE player_profiles
           SET best_days = ?, highest_rank_id = ?, total_runs = total_runs + 1, total_decisions = total_decisions + ?,
               career_xp = ?, current_salary = ?, wallet = ?, updated_at = ?
           WHERE user_id = ?`
        )
        .run(
          nextBestDays,
          nextHighestRank,
          input.decisionsCount,
          nextCareerXp,
          nextCurrentSalary,
          input.wallet,
          now,
          input.userId
        );

      this.db.prepare('DELETE FROM active_saves WHERE user_id = ?').run(input.userId);
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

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
    const totalRow = this.db
      .prepare('SELECT COUNT(*) as total FROM run_history WHERE user_id = ?')
      .get(userId) as { total: number };

    const rows = this.db
      .prepare(
        `SELECT id, shift_session_id, days_survived, rank_id, ending_id, decisions_count,
                final_kpi, final_sanity, final_boss, final_team, revive_used,
                career_xp, current_salary, wallet, verified, created_at
         FROM run_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?`
      )
      .all(userId, limit, offset) as Array<{
      id: string;
      shift_session_id: string | null;
      days_survived: number;
      rank_id: string;
      ending_id: string;
      decisions_count: number;
      final_kpi: number;
      final_sanity: number;
      final_boss: number;
      final_team: number;
      revive_used: number;
      career_xp: number;
      current_salary: number;
      wallet: number;
      verified: number;
      created_at: string;
    }>;

    return {
      total: totalRow.total,
      runs: rows.map((r) => ({
        id: r.id,
        shiftSessionId: r.shift_session_id,
        daysSurvived: r.days_survived,
        rankId: r.rank_id,
        endingId: r.ending_id,
        decisionsCount: r.decisions_count,
        finalStats: {
          kpi: r.final_kpi,
          sanity: r.final_sanity,
          boss: r.final_boss,
          team: r.final_team,
        },
        reviveUsed: Boolean(r.revive_used),
        careerXp: r.career_xp ?? 0,
        currentSalary: r.current_salary ?? 6_000_000,
        wallet: r.wallet ?? 0,
        verified: Boolean(r.verified),
        createdAt: r.created_at,
      })),
    };
  }

  async getLeaderboard(params: {
    limit: number;
    offset: number;
    department?: DepartmentId;
  }): Promise<{ entries: LeaderboardEntry[]; total: number }> {
    const whereClause = params.department ? 'WHERE p.department = ?' : '';
    const countArgs = params.department ? [params.department] : [];
    const countRow = this.db
      .prepare(
        `SELECT COUNT(*) as total FROM users u JOIN player_profiles p ON p.user_id = u.id ${whereClause}`
      )
      .get(...countArgs) as { total: number };

    const queryArgs = params.department
      ? [params.department, params.limit, params.offset]
      : [params.limit, params.offset];

    const rows = this.db
      .prepare(
        `SELECT
          u.id as user_id,
          u.username,
          p.display_name,
          p.department,
          p.avatar_config_json,
          p.best_days,
          p.highest_rank_id,
          p.total_runs,
          p.career_xp,
          p.current_salary,
          (SELECT COUNT(*) FROM unlocked_endings e WHERE e.user_id = u.id) as endings_count
         FROM users u
         JOIN player_profiles p ON p.user_id = u.id
         ${whereClause}
         ORDER BY p.best_days DESC, p.current_salary DESC, p.total_decisions DESC, endings_count DESC
         LIMIT ? OFFSET ?`
      )
      .all(...queryArgs) as Array<{
      user_id: string;
      username: string;
      display_name: string;
      department: string;
      avatar_config_json: string;
      best_days: number;
      highest_rank_id: string;
      total_runs: number;
      career_xp: number;
      current_salary: number;
      endings_count: number;
    }>;

    return {
      total: countRow.total,
      entries: rows.map((r) => ({
        userId: r.user_id,
        username: r.username,
        displayName: r.display_name,
        department: r.department,
        avatarConfig: safeParseJson(r.avatar_config_json, DEFAULT_AVATAR_CONFIG),
        bestDays: r.best_days,
        highestRankId: r.highest_rank_id,
        totalRuns: r.total_runs,
        careerXp: r.career_xp ?? 0,
        currentSalary: r.current_salary ?? 6_000_000,
        endingsCount: r.endings_count,
      })),
    };
  }

  async listUserEntitlements(userId: string): Promise<string[]> {
    const rows = this.db
      .prepare('SELECT product_id FROM entitlements WHERE user_id = ? ORDER BY granted_at ASC')
      .all(userId) as Array<{ product_id: string }>;
    return rows.map((r) => r.product_id);
  }

  async findReceiptByTokenHash(purchaseTokenHash: string): Promise<IapReceiptRecord | null> {
    const row = this.db
      .prepare(
        'SELECT id, user_id, platform, product_id, purchase_token_hash, order_id, status, raw_payload_json, verified_at, created_at FROM iap_receipts WHERE purchase_token_hash = ?'
      )
      .get(purchaseTokenHash) as
      | {
          id: string;
          user_id: string;
          platform: string;
          product_id: string;
          purchase_token_hash: string;
          order_id: string | null;
          status: string;
          raw_payload_json: string;
          verified_at: string;
          created_at: string;
        }
      | undefined;

    if (!row) return null;
    return {
      id: row.id,
      userId: row.user_id,
      platform: row.platform,
      productId: row.product_id,
      purchaseTokenHash: row.purchase_token_hash,
      orderId: row.order_id,
      status: row.status,
      rawPayload: safeParseJson<Record<string, unknown>>(row.raw_payload_json, {}),
      verifiedAt: row.verified_at,
      createdAt: row.created_at,
    };
  }

  async recordReceiptAndGrantEntitlements(input: RecordPurchaseInput): Promise<string[]> {
    const now = new Date().toISOString();
    try {
      this.db.exec('BEGIN');
      this.db
        .prepare(
          `INSERT INTO iap_receipts (
            id, user_id, platform, product_id, purchase_token_hash,
            order_id, status, raw_payload_json, verified_at, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          input.receiptId,
          input.userId,
          input.platform,
          input.productId,
          input.purchaseTokenHash,
          input.orderId,
          input.status,
          JSON.stringify(input.rawPayload),
          now,
          now
        );

      const grantStmt = this.db.prepare(
        `INSERT INTO entitlements (id, user_id, product_id, source, granted_at, expires_at)
         VALUES (?, ?, ?, ?, ?, NULL)
         ON CONFLICT(user_id, product_id) DO NOTHING`
      );
      for (const productId of input.grantProductIds) {
        grantStmt.run(crypto.randomUUID(), input.userId, productId, input.platform, now);
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return this.listUserEntitlements(input.userId);
  }

  async getRemoteConfigOverrides(): Promise<Record<string, unknown>> {
    const rows = this.db
      .prepare('SELECT key, value_json FROM remote_config')
      .all() as Array<{ key: string; value_json: string }>;

    const overrides: Record<string, unknown> = {};
    for (const row of rows) {
      overrides[row.key] = safeParseJson(row.value_json, null);
    }
    return overrides;
  }
}
