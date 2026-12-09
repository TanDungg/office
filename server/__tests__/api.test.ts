import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { loadConfig } from '../config/env.js';
import { SqliteGameRepository } from '../repositories/SqliteGameRepository.js';

let server: Server;
let baseUrl: string;
let repo: SqliteGameRepository;

beforeAll(async () => {
  repo = new SqliteGameRepository(':memory:');
  const config = loadConfig({
    nodeEnv: 'test',
    rateLimitEnabled: false,
    logLevel: 'silent',
    corsOrigins: ['http://localhost:5173', 'http://localhost:5178'],
  });
  const app = createApp(repo, config);

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
  await repo.close();
});

describe('Office Survivor Production Backend API', () => {
  let accessToken = '';
  let refreshToken = '';
  let userId = '';
  let shiftSessionId = '';

  it('GET /api/health, /api/ready, /api/docs.json, and /api/config return 200', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    expect(health.status).toBe(200);
    expect(((await health.json()) as { status: string }).status).toBe('ok');

    const ready = await fetch(`${baseUrl}/api/ready`);
    expect(ready.status).toBe(200);
    expect(((await ready.json()) as { status: string }).status).toBe('ready');

    const docs = await fetch(`${baseUrl}/api/docs.json`);
    expect(docs.status).toBe(200);
    const spec = (await docs.json()) as { openapi: string; paths: Record<string, unknown> };
    expect(spec.openapi).toBe('3.0.3');
    expect(spec.paths['/api/auth/account']).toBeDefined();

    const cfg = await fetch(`${baseUrl}/api/config`);
    expect(cfg.status).toBe(200);
    const cfgBody = (await cfg.json()) as {
      minClientVersion: string;
      featureFlags: { enableIapStore: boolean };
    };
    expect(cfgBody.minClientVersion).toBeTruthy();
    expect(cfgBody.featureFlags.enableIapStore).toBe(true);
  });

  it('POST /api/auth/register creates fresh Intern with access+refresh tokens and rejects duplicates', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'minh_dev',
        email: 'minh@startup.vn',
        password: 'password123',
        displayName: 'Minh Coder',
        department: 'engineering',
        guestProgress: {
          bestDays: 9,
          highestRankId: 'junior',
          unlockedEndings: ['kpi_low'],
          encounters: { boss_minh: 3 },
        },
      }),
    });

    expect(res.status).toBe(201);
    const data = (await res.json()) as {
      token: string;
      accessToken: string;
      refreshToken: string;
      account: {
        user: { id: string; username: string };
        profile: {
          displayName: string;
          bestDays: number;
          highestRankId: string;
          careerXp: number;
          currentSalary: number;
          wallet: number;
        };
        unlockedEndings: string[];
        encounters: Record<string, number>;
        entitlements: string[];
      };
    };

    expect(data.accessToken).toBeTruthy();
    expect(data.refreshToken).toBeTruthy();
    expect(data.account.user.username).toBe('minh_dev');
    expect(data.account.profile.displayName).toBe('Minh Coder');
    expect(data.account.profile.bestDays).toBe(0);
    expect(data.account.profile.highestRankId).toBe('intern');
    expect(data.account.profile.careerXp).toBe(0);
    expect(data.account.profile.currentSalary).toBe(6_000_000);
    expect(data.account.profile.wallet).toBe(0);
    expect(data.account.unlockedEndings).toEqual([]);
    expect(data.account.encounters).toEqual({});
    expect(data.account.entitlements).toEqual([]);

    accessToken = data.accessToken;
    refreshToken = data.refreshToken;
    userId = data.account.user.id;

    const dup = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'minh_dev',
        email: 'other@startup.vn',
        password: 'password123',
      }),
    });
    expect(dup.status).toBe(409);
  });

  it('POST /api/auth/refresh rotates refresh tokens and revokes family on reuse', async () => {
    const oldRefresh = refreshToken;
    const rotatedRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefresh }),
    });
    expect(rotatedRes.status).toBe(200);
    const rotated = (await rotatedRes.json()) as {
      accessToken: string;
      refreshToken: string;
    };
    expect(rotated.accessToken).toBeTruthy();
    expect(rotated.refreshToken).toBeTruthy();
    expect(rotated.refreshToken).not.toBe(oldRefresh);

    // Reusing oldRefresh must trigger reuse detection and revoke the rotated token too
    const reuseRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefresh }),
    });
    expect(reuseRes.status).toBe(401);
    const reuseBody = (await reuseRes.json()) as { code: string };
    expect(reuseBody.code).toBe('TOKEN_REUSE_DETECTED');

    // Newly rotated token must now also be revoked
    const afterReuseRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rotated.refreshToken }),
    });
    expect(afterReuseRes.status).toBe(401);

    // Re-login to get a fresh active session
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'minh@startup.vn', password: 'password123' }),
    });
    expect(loginRes.status).toBe(200);
    const loginData = (await loginRes.json()) as {
      accessToken: string;
      refreshToken: string;
    };
    accessToken = loginData.accessToken;
    refreshToken = loginData.refreshToken;
  });

  it('POST /api/auth/login rejects wrong password and GET /api/auth/me enforces auth', async () => {
    const bad = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'minh_dev', password: 'wrong' }),
    });
    expect(bad.status).toBe(401);

    const unauth = await fetch(`${baseUrl}/api/auth/me`);
    expect(unauth.status).toBe(401);

    const auth = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(auth.status).toBe(200);
    const body = (await auth.json()) as { account: { user: { id: string } } };
    expect(body.account.user.id).toBe(userId);
  });

  it('PUT /api/auth/password verifies current password and updates hash', async () => {
    const wrong = await fetch(`${baseUrl}/api/auth/password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'wrong_password',
        newPassword: 'newpassword456',
      }),
    });
    expect(wrong.status).toBe(401);

    const okRes = await fetch(`${baseUrl}/api/auth/password`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'password123',
        newPassword: 'newpassword456',
      }),
    });
    expect(okRes.status).toBe(200);
    const okData = (await okRes.json()) as {
      accessToken: string;
      refreshToken: string;
    };
    accessToken = okData.accessToken;
    refreshToken = okData.refreshToken;

    const loginNew = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'minh_dev', password: 'newpassword456' }),
    });
    expect(loginNew.status).toBe(200);
  });

  it('PUT /api/profile updates custom avatar and display name', async () => {
    const res = await fetch(`${baseUrl}/api/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        displayName: 'Minh Senior',
        department: 'product',
        avatarConfig: {
          genderStyle: 'spiky',
          skinTone: '#f4c7a1',
          hairColor: '#6d28d9',
          outfitColor: '#10b981',
          bgColor: '#064e3b',
          glasses: true,
          accessory: 'headphones',
        },
      }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      profile: {
        displayName: string;
        department: string;
        avatarConfig: { genderStyle: string; glasses: boolean };
      };
    };
    expect(body.profile.displayName).toBe('Minh Senior');
    expect(body.profile.department).toBe('product');
    expect(body.profile.avatarConfig.genderStyle).toBe('spiky');
    expect(body.profile.avatarConfig.glasses).toBe(true);
  });

  it('PUT /api/game/save handles cloud save versioning conflicts', async () => {
    const save1 = await fetch(`${baseUrl}/api/game/save`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        gameState: { day: 7, stats: { kpi: 60, sanity: 45, boss: 55, team: 50 } },
        encounterCharacterId: 'boss_minh',
      }),
    });
    expect(save1.status).toBe(200);
    const body1 = (await save1.json()) as { version: number };
    expect(body1.version).toBe(1);

    const conflict = await fetch(`${baseUrl}/api/game/save`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        gameState: { day: 8 },
        expectedVersion: 99,
      }),
    });
    expect(conflict.status).toBe(409);

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const me = (await meRes.json()) as {
      account: {
        activeSave: { day: number } | null;
        encounters: Record<string, number>;
      };
    };
    expect(me.account.activeSave?.day).toBe(7);
    expect(me.account.encounters.boss_minh).toBe(1);
  });

  it('Shift session + anti-cheat validation + leaderboard pagination work end-to-end', async () => {
    const startRes = await fetch(`${baseUrl}/api/game/sessions/start`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ day: 1, clientVersion: '0.2.0' }),
    });
    expect(startRes.status).toBe(201);
    const startData = (await startRes.json()) as { shiftSessionId: string };
    shiftSessionId = startData.shiftSessionId;

    // Forged run must be rejected with 422 ANTI_CHEAT_REJECTED
    const cheatRes = await fetch(`${baseUrl}/api/game/runs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        shiftSessionId,
        daysSurvived: 2,
        rankId: 'intern',
        endingId: 'sanity_low',
        decisionsCount: 10,
        finalStats: { kpi: 65, sanity: 0, boss: 55, team: 45 },
        careerXp: 99_999,
        currentSalary: 900_000_000,
      }),
    });
    expect(cheatRes.status).toBe(422);
    expect(((await cheatRes.json()) as { code: string }).code).toBe('ANTI_CHEAT_REJECTED');

    // Legitimate run succeeds and marks shift session completed
    const runRes = await fetch(`${baseUrl}/api/game/runs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        shiftSessionId,
        daysSurvived: 22,
        rankId: 'lead',
        endingId: 'sanity_low',
        decisionsCount: 21,
        finalStats: { kpi: 65, sanity: 0, boss: 55, team: 45 },
        reviveUsed: false,
        careerXp: 540,
        currentSalary: 37_800_000,
        wallet: 4_500_000,
      }),
    });
    expect(runRes.status).toBe(201);
    const runBody = (await runRes.json()) as {
      isNewEnding: boolean;
      verified: boolean;
      account: {
        profile: {
          bestDays: number;
          highestRankId: string;
          careerXp: number;
          currentSalary: number;
          wallet: number;
        };
        unlockedEndings: string[];
        activeSave: unknown;
        recentRuns: Array<{ daysSurvived: number }>;
      };
    };
    expect(runBody.verified).toBe(true);
    expect(runBody.isNewEnding).toBe(true);
    expect(runBody.account.profile.bestDays).toBe(22);
    expect(runBody.account.profile.highestRankId).toBe('lead');
    expect(runBody.account.activeSave).toBeNull();
    expect(runBody.account.recentRuns[0].daysSurvived).toBe(22);

    // Replaying same shiftSessionId fails with 409
    const replayRes = await fetch(`${baseUrl}/api/game/runs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        shiftSessionId,
        daysSurvived: 22,
        rankId: 'lead',
        endingId: 'sanity_low',
        decisionsCount: 21,
        finalStats: { kpi: 65, sanity: 0, boss: 55, team: 45 },
      }),
    });
    expect(replayRes.status).toBe(409);

    const lbRes = await fetch(`${baseUrl}/api/leaderboard?limit=10&offset=0&department=product`);
    expect(lbRes.status).toBe(200);
    const lb = (await lbRes.json()) as {
      leaderboard: Array<{ userId: string; bestDays: number }>;
      pagination: { total: number; limit: number; offset: number };
    };
    expect(lb.pagination.total).toBe(1);
    expect(lb.leaderboard[0].userId).toBe(userId);
    expect(lb.leaderboard[0].bestDays).toBe(22);
  });

  it('Google Play IAP catalog, purchase verification, idempotency & cross-account protection work', async () => {
    const catRes = await fetch(`${baseUrl}/api/store/catalog`);
    expect(catRes.status).toBe(200);
    const cat = (await catRes.json()) as { products: Array<{ id: string }> };
    expect(cat.products.length).toBeGreaterThanOrEqual(4);

    const verifyRes = await fetch(`${baseUrl}/api/store/verify-purchase`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        platform: 'google_play',
        productId: 'bundle_all',
        purchaseToken: 'gp-sandbox-token-1234567890',
        orderId: 'GPA.1234-5678-9012',
      }),
    });
    expect(verifyRes.status).toBe(200);
    const verifyBody = (await verifyRes.json()) as {
      ok: boolean;
      idempotent: boolean;
      entitlements: string[];
    };
    expect(verifyBody.ok).toBe(true);
    expect(verifyBody.idempotent).toBe(false);
    expect(verifyBody.entitlements).toContain('remove_ads');
    expect(verifyBody.entitlements).toContain('bundle_all');

    // Idempotent retry by same user returns 200 idempotent: true
    const retryRes = await fetch(`${baseUrl}/api/store/verify-purchase`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        platform: 'google_play',
        productId: 'bundle_all',
        purchaseToken: 'gp-sandbox-token-1234567890',
      }),
    });
    expect(retryRes.status).toBe(200);
    expect(((await retryRes.json()) as { idempotent: boolean }).idempotent).toBe(true);

    // Another user trying to claim the same receipt gets 409 RECEIPT_ALREADY_CLAIMED
    const otherReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'linh_qa',
        email: 'linh@startup.vn',
        password: 'password123',
      }),
    });
    const otherData = (await otherReg.json()) as { accessToken: string };
    const stealRes = await fetch(`${baseUrl}/api/store/verify-purchase`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${otherData.accessToken}`,
      },
      body: JSON.stringify({
        platform: 'google_play',
        productId: 'bundle_all',
        purchaseToken: 'gp-sandbox-token-1234567890',
      }),
    });
    expect(stealRes.status).toBe(409);
  });

  it('POST /api/auth/logout & DELETE /api/auth/account comply with Google Play account deletion', async () => {
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ refreshToken }),
    });
    expect(logoutRes.status).toBe(200);

    // Wrong password rejected
    const badDel = await fetch(`${baseUrl}/api/auth/account`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ password: 'wrong' }),
    });
    expect(badDel.status).toBe(401);

    // Right password permanently deletes user and cascades all data
    const okDel = await fetch(`${baseUrl}/api/auth/account`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ password: 'newpassword456' }),
    });
    expect(okDel.status).toBe(200);

    const meAfter = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(meAfter.status).toBe(404);
  });

  it('Rate limiter blocks excess auth requests with 429 RATE_LIMIT_EXCEEDED', async () => {
    const rlRepo = new SqliteGameRepository(':memory:');
    const rlApp = createApp(
      rlRepo,
      loadConfig({
        nodeEnv: 'test',
        rateLimitEnabled: true,
        logLevel: 'silent',
      })
    );

    let rlServer: Server | undefined;
    try {
      const rlUrl = await new Promise<string>((resolve) => {
        rlServer = rlApp.listen(0, () => {
          const addr = rlServer!.address() as AddressInfo;
          resolve(`http://127.0.0.1:${addr.port}`);
        });
      });

      let hit429 = false;
      for (let i = 0; i < 25; i++) {
        const res = await fetch(`${rlUrl}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: 'nobody', password: 'wrong' }),
        });
        if (res.status === 429) {
          hit429 = true;
          break;
        }
      }
      expect(hit429).toBe(true);
    } finally {
      if (rlServer) {
        await new Promise<void>((resolve) => rlServer!.close(() => resolve()));
      }
      await rlRepo.close();
    }
  });

  it('POST /api/live/event normalizes TikFinity webhook events and updates GET /api/live/status', async () => {
    const postRes = await fetch(`${baseUrl}/api/live/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'gift',
        uniqueId: 'khach_vip_99',
        giftName: 'Rose',
        diamondCount: 1,
        repeatCount: 3,
      }),
    });
    expect(postRes.status).toBe(202);
    const postBody = (await postRes.json()) as {
      ok: boolean;
      event: { type: string; username: string; giftName: string; coins: number; count: number };
    };
    expect(postBody.ok).toBe(true);
    expect(postBody.event.type).toBe('gift');
    expect(postBody.event.username).toBe('khach_vip_99');
    expect(postBody.event.count).toBe(3);

    const statusRes = await fetch(`${baseUrl}/api/live/status`);
    expect(statusRes.status).toBe(200);
    const statusBody = (await statusRes.json()) as {
      ok: boolean;
      totalEvents: number;
      tiktok: { status: string };
    };
    expect(statusBody.ok).toBe(true);
    expect(statusBody.totalEvents).toBeGreaterThanOrEqual(1);
    expect(statusBody.tiktok.status).toBe('idle');

    // Invalid username rejected cleanly with 400
    const badConnect = await fetch(`${baseUrl}/api/live/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: '   ' }),
    });
    expect(badConnect.status).toBe(400);

    // Disconnect returns idle state cleanly
    const discRes = await fetch(`${baseUrl}/api/live/disconnect`, {
      method: 'POST',
    });
    expect(discRes.status).toBe(200);
    const discBody = (await discRes.json()) as { ok: boolean; tiktok: { status: string } };
    expect(discBody.ok).toBe(true);
    expect(discBody.tiktok.status).toBe('idle');
  });
});
