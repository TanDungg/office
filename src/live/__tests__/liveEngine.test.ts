import { describe, expect, it } from 'vitest';
import { createShiftState } from '../../game3d/officeSimulation';
import { createInitialLifeState } from '../../lifeSim/lifeEngine';
import {
  applyLiveEventToGame,
  createInitialLiveSession,
  resolveGiftKey,
  tickLiveSession,
} from '../liveEngine';

describe('TikTok LIVE Two-Faction Engine', () => {
  it('accumulates likes and triggers community milestone every 100 likes', () => {
    const sim = { ...createShiftState(1), energy: 50, stress: 40 };
    const life = createInitialLifeState('engineering');
    const session = createInitialLiveSession();

    const first = applyLiveEventToGame(sim, life, session, {
      type: 'like',
      username: 'viewer_1',
      likes: 60,
    });
    expect(first.session.likeProgress).toBe(60);
    expect(first.sim.energy).toBe(50);

    const second = applyLiveEventToGame(first.sim, first.life, first.session, {
      type: 'like',
      username: 'viewer_2',
      likes: 55,
    });
    expect(second.session.likeProgress).toBe(15);
    expect(second.session.totalLikes).toBe(115);
    expect(second.sim.energy).toBe(62);
    expect(second.sim.stress).toBe(30);
    expect(second.session.recentAlerts.length).toBe(1);
  });

  it('handles Save Team gifts (Rose, Sunglasses, Money Gun) and Troll Team gifts (TikTok, Panda, Hat, Galaxy)', () => {
    let sim = { ...createShiftState(1), energy: 60, kpiCurrent: 10, wallet: 100_000 };
    let life = createInitialLifeState('finance');
    let session = createInitialLiveSession();

    // Save gift: Rose
    const roseRes = applyLiveEventToGame(sim, life, session, {
      type: 'gift',
      username: 'minh_dev',
      giftName: 'Hoa hồng',
      coins: 1,
      count: 2,
    });
    sim = roseRes.sim;
    life = roseRes.life;
    session = roseRes.session;
    expect(roseRes.isGood).toBe(true);
    expect(session.savePoints).toBe(2);
    expect(session.topSaver?.username).toBe('minh_dev');
    expect(sim.kpiCurrent).toBe(22);

    // Save gift: Money Gun -> CEO Bailout
    const gunRes = applyLiveEventToGame(sim, life, session, {
      type: 'gift',
      username: 'chu_tich',
      giftName: 'Money Gun',
      coins: 500,
      count: 1,
    });
    sim = gunRes.sim;
    life = gunRes.life;
    session = gunRes.session;
    expect(sim.wallet).toBe(600_000);
    expect(session.vipSpotlight?.faction).toBe('save');
    expect(session.topSaver?.username).toBe('chu_tich');

    // Troll gift: Panda -> spawns urgent deadlines
    const taskCountBefore = sim.activeTasks.length;
    const pandaRes = applyLiveEventToGame(sim, life, session, {
      type: 'gift',
      username: 'anti_kpi',
      giftName: 'Panda',
      coins: 10,
      count: 1,
    });
    sim = pandaRes.sim;
    session = pandaRes.session;
    expect(pandaRes.isGood).toBe(false);
    expect(sim.activeTasks.length).toBeGreaterThan(taskCountBefore);
    expect(session.topTroller?.username).toBe('anti_kpi');

    // Troll gift: Hat -> triggers wifi outage timer
    const hatRes = applyLiveEventToGame(sim, life, session, {
      type: 'gift',
      username: 'anti_kpi',
      giftName: 'Hat',
      coins: 99,
    });
    expect(hatRes.session.wifiOutageTimer).toBe(10);

    const ticked = tickLiveSession(hatRes.session, 0.1);
    expect(ticked.wifiOutageTimer).toBeLessThan(10);
  });

  it('resolves gift keys from Vietnamese/English names and coin tier fallbacks', () => {
    expect(resolveGiftKey('Hoa hồng đỏ', 1)).toBe('rose');
    expect(resolveGiftKey('TikTok', 1)).toBe('tiktok');
    expect(resolveGiftKey('Kem ốc quế', 5)).toBe('ice_cream');
    expect(resolveGiftKey('Galaxy', 1000)).toBe('galaxy');
    expect(resolveGiftKey('Unknown Gift', 500)).toBe('money_gun');
  });
});
