import { LocalizedText } from '../engine/types';
import { OfficeSimState, StationId } from '../game3d/types';
import { LifeState } from '../lifeSim/types';

export type LiveFaction = 'save' | 'troll';

export type LiveGiftKey =
  | 'rose'
  | 'tiktok'
  | 'ice_cream'
  | 'panda'
  | 'sunglasses'
  | 'hat'
  | 'money_gun'
  | 'galaxy';

export interface LiveGiftRule {
  key: LiveGiftKey;
  faction: LiveFaction;
  emoji: string;
  coins: number;
  name: LocalizedText;
  effectLabel: LocalizedText;
}

export interface LiveIncomingEvent {
  id?: string;
  type: 'gift' | 'like' | 'follow' | 'share' | 'chat';
  username: string;
  giftName?: string;
  coins?: number;
  count?: number;
  likes?: number;
  comment?: string;
}

export interface LiveAlert {
  id: number;
  faction: LiveFaction | 'community';
  emoji: string;
  username: string;
  text: LocalizedText;
  ttl: number;
}

export interface LivePollState {
  '1': number;
  '2': number;
  '3': number;
}

export interface LiveVipSpotlight {
  username: string;
  emoji: string;
  title: LocalizedText;
  faction: LiveFaction;
  ttl: number;
}

export interface TikTokLiveStatus {
  status: 'idle' | 'connecting' | 'connected' | 'error';
  username: string | null;
  roomId: string | null;
  viewerCount: number;
  errorMessage: string | null;
  connectedAt: string | null;
}

export interface LiveSessionState {
  savePoints: number;
  trollPoints: number;
  likeProgress: number;
  likeGoal: number;
  totalLikes: number;
  totalGifts: number;
  topSaver: { username: string; points: number } | null;
  topTroller: { username: string; points: number } | null;
  saverTotals: Record<string, number>;
  trollerTotals: Record<string, number>;
  recentAlerts: LiveAlert[];
  wifiOutageTimer: number;
  vipSpotlight: LiveVipSpotlight | null;
  pollVotes: LivePollState;
}

export const LIVE_GIFT_RULES: Record<LiveGiftKey, LiveGiftRule> = {
  rose: {
    key: 'rose',
    faction: 'save',
    emoji: '🌹',
    coins: 1,
    name: { vi: 'Hoa hồng', en: 'Rose' },
    effectLabel: { vi: 'Cà phê +KPI', en: 'Coffee +KPI' },
  },
  ice_cream: {
    key: 'ice_cream',
    faction: 'save',
    emoji: '🍦',
    coins: 5,
    name: { vi: 'Kem / Donut', en: 'Ice Cream' },
    effectLabel: { vi: 'Team gánh +No', en: 'Team Boost' },
  },
  sunglasses: {
    key: 'sunglasses',
    faction: 'save',
    emoji: '🕶️',
    coins: 30,
    name: { vi: 'Kính râm', en: 'Sunglasses' },
    effectLabel: { vi: 'Khiên Sếp 15s', en: '15s Shield' },
  },
  money_gun: {
    key: 'money_gun',
    faction: 'save',
    emoji: '💸',
    coins: 500,
    name: { vi: 'Súng tiền', en: 'Money Gun' },
    effectLabel: { vi: 'Chủ Tịch Bảo Kê', en: 'CEO Bailout' },
  },
  tiktok: {
    key: 'tiktok',
    faction: 'troll',
    emoji: '🎵',
    coins: 1,
    name: { vi: 'TikTok', en: 'TikTok' },
    effectLabel: { vi: 'Gọi Sếp soi!', en: 'Call Boss!' },
  },
  panda: {
    key: 'panda',
    faction: 'troll',
    emoji: '🐼',
    coins: 10,
    name: { vi: 'Gấu trúc', en: 'Panda' },
    effectLabel: { vi: 'Bão Deadline!', en: 'Deadline Storm!' },
  },
  hat: {
    key: 'hat',
    faction: 'troll',
    emoji: '🎩',
    coins: 99,
    name: { vi: 'Mũ / Nón', en: 'Magic Hat' },
    effectLabel: { vi: 'Mất Wifi 10s!', en: 'Wifi Out 10s!' },
  },
  galaxy: {
    key: 'galaxy',
    faction: 'troll',
    emoji: '🌌',
    coins: 1000,
    name: { vi: 'Galaxy', en: 'Galaxy' },
    effectLabel: { vi: 'Sếp Nổi Điên!', en: 'Boss Rage VIP!' },
  },
};

let alertSeq = 1;
let liveTaskSeq = 1;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createInitialLiveSession(): LiveSessionState {
  return {
    savePoints: 0,
    trollPoints: 0,
    likeProgress: 0,
    likeGoal: 100,
    totalLikes: 0,
    totalGifts: 0,
    topSaver: null,
    topTroller: null,
    saverTotals: {},
    trollerTotals: {},
    recentAlerts: [],
    wifiOutageTimer: 0,
    vipSpotlight: null,
    pollVotes: { '1': 0, '2': 0, '3': 0 },
  };
}

export function resolveGiftKey(giftName?: string, coins?: number): LiveGiftKey {
  const normalized = (giftName ?? '').trim().toLowerCase();
  if (normalized.includes('rose') || normalized.includes('hoa hồng') || normalized.includes('hồng')) {
    return 'rose';
  }
  if (normalized.includes('tiktok') || normalized.includes('nhạc')) {
    return 'tiktok';
  }
  if (normalized.includes('ice') || normalized.includes('kem') || normalized.includes('donut')) {
    return 'ice_cream';
  }
  if (normalized.includes('panda') || normalized.includes('gấu') || normalized.includes('tạ')) {
    return 'panda';
  }
  if (
    normalized.includes('sunglass') ||
    normalized.includes('kính') ||
    normalized.includes('perfume') ||
    normalized.includes('nước hoa')
  ) {
    return 'sunglasses';
  }
  if (normalized.includes('hat') || normalized.includes('mũ') || normalized.includes('nón') || normalized.includes('corgi')) {
    return 'hat';
  }
  if (normalized.includes('money') || normalized.includes('súng') || normalized.includes('tiền')) {
    return 'money_gun';
  }
  if (normalized.includes('galaxy') || normalized.includes('lion') || normalized.includes('sư tử') || normalized.includes('vũ trụ')) {
    return 'galaxy';
  }

  const c = coins ?? 1;
  if (c >= 1000) return 'galaxy';
  if (c >= 400) return 'money_gun';
  if (c >= 50) return 'hat';
  if (c >= 20) return 'sunglasses';
  if (c >= 8) return 'panda';
  if (c >= 3) return 'ice_cream';
  return 'rose';
}

function spawnUrgentDeadlineTasks(sim: OfficeSimState, desiredCount: number): OfficeSimState {
  const candidateStations: Array<{ stationId: StationId; title: LocalizedText; kpi: number }> = [
    {
      stationId: 'intern_desk',
      title: { vi: '🔥 LIVE Bug Production!', en: '🔥 LIVE Prod Bug!' },
      kpi: 18,
    },
    {
      stationId: 'printer',
      title: { vi: '🔥 LIVE In Hồ Sơ Gấp!', en: '🔥 LIVE Rush Docs!' },
      kpi: 16,
    },
    {
      stationId: 'meeting_room',
      title: { vi: '🔥 LIVE Khách Hàng Kêu!', en: '🔥 LIVE Client Call!' },
      kpi: 22,
    },
    {
      stationId: 'boss_office',
      title: { vi: '🔥 LIVE Báo Cáo Sếp!', en: '🔥 LIVE Boss Deck!' },
      kpi: 24,
    },
  ];

  const occupied = new Set(sim.activeTasks.map((t) => t.stationId));
  const nextTasks = [...sim.activeTasks];
  let spawned = 0;

  for (const cand of candidateStations) {
    if (spawned >= desiredCount) break;
    if (occupied.has(cand.stationId)) continue;
    occupied.add(cand.stationId);
    liveTaskSeq += 1;
    nextTasks.push({
      id: `live_task_${liveTaskSeq}`,
      type: 'fix_intern_bug',
      stationId: cand.stationId,
      title: cand.title,
      progress: 0,
      timeLeft: 26,
      maxTime: 26,
      kpiReward: cand.kpi,
      scoreReward: 220,
      urgent: true,
    });
    spawned += 1;
  }

  return {
    ...sim,
    activeTasks: nextTasks,
  };
}

function pushAlert(session: LiveSessionState, alert: Omit<LiveAlert, 'id'>): LiveAlert[] {
  alertSeq += 1;
  return [{ ...alert, id: alertSeq }, ...session.recentAlerts].slice(0, 4);
}

function pickTopContributor(totals: Record<string, number>): { username: string; points: number } | null {
  let best: { username: string; points: number } | null = null;
  for (const [username, points] of Object.entries(totals)) {
    if (!best || points > best.points) {
      best = { username, points };
    }
  }
  return best;
}

export function applyLiveEventToGame(
  prevSim: OfficeSimState,
  prevLife: LifeState,
  prevSession: LiveSessionState,
  event: LiveIncomingEvent
): {
  sim: OfficeSimState;
  life: LifeState;
  session: LiveSessionState;
  burstColor: number;
  isGood: boolean;
} {
  const user = (event.username || 'Khán giả').trim() || 'Khán giả';
  let sim: OfficeSimState = {
    ...prevSim,
    player: { ...prevSim.player },
    npcs: prevSim.npcs.map((n) => ({ ...n })),
    activeTasks: [...prevSim.activeTasks],
  };
  let life: LifeState = { ...prevLife };
  let session: LiveSessionState = {
    ...prevSession,
    saverTotals: { ...prevSession.saverTotals },
    trollerTotals: { ...prevSession.trollerTotals },
    pollVotes: { ...prevSession.pollVotes },
    recentAlerts: [...prevSession.recentAlerts],
  };

  if (event.type === 'like') {
    const inc = Math.max(1, Math.min(500, event.likes ?? event.count ?? 15));
    const combined = session.likeProgress + inc;
    const triggers = Math.floor(combined / session.likeGoal);
    session.likeProgress = combined % session.likeGoal;
    session.totalLikes += inc;

    if (triggers > 0) {
      sim.energy = clamp(sim.energy + 12 * triggers, 0, 100);
      sim.stress = clamp(sim.stress - 10 * triggers, 0, 100);
      sim.score += 60 * triggers;
      session.recentAlerts = pushAlert(session, {
        faction: 'community',
        emoji: '❤️',
        username: user,
        text: {
          vi: `Cả phòng đạt mốc ${session.likeGoal} Tim! (+12 Tỉnh, -10 Stress)`,
          en: `${session.likeGoal} Likes milestone! (+12 Energy, -10 Stress)`,
        },
        ttl: 3.6,
      });
      return { sim, life, session, burstColor: 0xf43f5e, isGood: true };
    }
    return { sim, life, session, burstColor: 0xf472b6, isGood: true };
  }

  if (event.type === 'follow') {
    sim.teamMorale = clamp(sim.teamMorale + 6, 0, 100);
    sim.stress = clamp(sim.stress - 5, 0, 100);
    sim.score += 30;
    session.recentAlerts = pushAlert(session, {
      faction: 'community',
      emoji: '🎉',
      username: user,
      text: {
        vi: `@${user} vừa Follow gia nhập team! (+6 Team)`,
        en: `@${user} followed & joined the team! (+6 Team)`,
      },
      ttl: 3.4,
    });
    return { sim, life, session, burstColor: 0x38bdf8, isGood: true };
  }

  if (event.type === 'share') {
    sim.player.stealthCloakTimer = Math.max(sim.player.stealthCloakTimer, 5);
    session.recentAlerts = pushAlert(session, {
      faction: 'save',
      emoji: '🔗',
      username: user,
      text: {
        vi: `@${user} Share phiên LIVE → Khiên che 5s!`,
        en: `@${user} shared stream → 5s Stealth Shield!`,
      },
      ttl: 3.4,
    });
    return { sim, life, session, burstColor: 0x34d399, isGood: true };
  }

  if (event.type === 'chat') {
    const text = (event.comment ?? '').trim();
    const firstChar = text[0];
    if (firstChar === '1' || firstChar === '2' || firstChar === '3') {
      session.pollVotes[firstChar] += 1;
      session.recentAlerts = pushAlert(session, {
        faction: 'community',
        emoji: '💬',
        username: user,
        text: {
          vi: `@${user} vừa vote [${firstChar}]`,
          en: `@${user} voted [${firstChar}]`,
        },
        ttl: 2.5,
      });
    }
    return { sim, life, session, burstColor: 0x94a3b8, isGood: true };
  }

  // GIFT HANDLING (Phe Cứu vs Phe Hành)
  const giftKey = resolveGiftKey(event.giftName, event.coins);
  const rule = LIVE_GIFT_RULES[giftKey];
  const combo = Math.max(1, Math.min(20, event.count ?? 1));
  const totalPoints = Math.max(1, rule.coins * combo);
  session.totalGifts += combo;

  if (rule.faction === 'save') {
    session.savePoints += totalPoints;
    session.saverTotals[user] = (session.saverTotals[user] ?? 0) + totalPoints;
    session.topSaver = pickTopContributor(session.saverTotals);
  } else {
    session.trollPoints += totalPoints;
    session.trollerTotals[user] = (session.trollerTotals[user] ?? 0) + totalPoints;
    session.topTroller = pickTopContributor(session.trollerTotals);
  }

  const effectiveScale = Math.min(5, combo);
  let burstColor = 0x34d399;

  switch (giftKey) {
    case 'rose':
      sim.energy = clamp(sim.energy + 15 * effectiveScale, 0, 100);
      sim.stress = clamp(sim.stress - 8 * effectiveScale, 0, 100);
      sim.kpiCurrent += 6 * effectiveScale;
      sim.score += 80 * effectiveScale;
      burstColor = 0xf59e0b;
      break;
    case 'ice_cream':
      sim.kpiCurrent += 18 * Math.min(3, combo);
      sim.teamMorale = clamp(sim.teamMorale + 6 * effectiveScale, 0, 100);
      life.hunger = clamp(life.hunger + 20 * effectiveScale, 0, 100);
      sim.score += 140 * Math.min(3, combo);
      burstColor = 0x10b981;
      break;
    case 'sunglasses':
      sim.player.stealthCloakTimer = Math.max(sim.player.stealthCloakTimer, 15);
      sim.bossSuspicion = clamp(sim.bossSuspicion - 18, 0, 100);
      sim.kpiCurrent += 12;
      sim.score += 220;
      burstColor = 0x38bdf8;
      break;
    case 'money_gun':
      sim.kpiCurrent += 40;
      sim.wallet += 500_000;
      sim.energy = 100;
      sim.stress = 0;
      sim.bossSuspicion = clamp(sim.bossSuspicion - 30, 0, 100);
      sim.score += 800;
      session.vipSpotlight = {
        username: user,
        emoji: '💸',
        title: { vi: 'CHỦ TỊCH BẢO KÊ (+500k +40 KPI)', en: 'VIP SAVIOR (+500k +40 KPI)' },
        faction: 'save',
        ttl: 16,
      };
      burstColor = 0xfacc15;
      break;
    case 'tiktok':
      sim.bossSuspicion = clamp(sim.bossSuspicion + 10 * Math.min(3, combo), 0, 95);
      sim.bossBehindDesk = true;
      sim.npcs = sim.npcs.map((npc) =>
        npc.isBoss
          ? {
              ...npc,
              x: -5.2,
              z: 1.6,
              alertState: 'suspicious',
            }
          : npc
      );
      burstColor = 0xf43f5e;
      break;
    case 'panda':
      sim = spawnUrgentDeadlineTasks(sim, Math.min(3, 1 + combo));
      sim.stress = clamp(sim.stress + 10, 0, 95);
      burstColor = 0xf97316;
      break;
    case 'hat':
      session.wifiOutageTimer = Math.max(session.wifiOutageTimer, 10);
      sim.stress = clamp(sim.stress + 14, 0, 95);
      burstColor = 0xa855f7;
      break;
    case 'galaxy':
      sim = spawnUrgentDeadlineTasks(sim, 3);
      sim.bossSuspicion = clamp(sim.bossSuspicion + 22, 0, 95);
      sim.stress = clamp(sim.stress + 18, 0, 95);
      sim.bossBehindDesk = true;
      session.vipSpotlight = {
        username: user,
        emoji: '🌌',
        title: { vi: 'KHÁCH VIP NỔI ĐÓA (+3 VIỆC KHẨN)', en: 'GALAXY BOSS STORM (+3 URGENT)' },
        faction: 'troll',
        ttl: 18,
      };
      burstColor = 0xe11d48;
      break;
  }

  const comboTag = combo > 1 ? ` x${combo}` : '';
  session.recentAlerts = pushAlert(session, {
    faction: rule.faction,
    emoji: rule.emoji,
    username: user,
    text: {
      vi: `@${user} tặng ${rule.emoji} ${rule.name.vi}${comboTag} → ${rule.effectLabel.vi}`,
      en: `@${user} sent ${rule.emoji} ${rule.name.en}${comboTag} → ${rule.effectLabel.en}`,
    },
    ttl: 4.0,
  });

  return {
    sim,
    life,
    session,
    burstColor,
    isGood: rule.faction === 'save',
  };
}

export function tickLiveSession(session: LiveSessionState, rawDt: number): LiveSessionState {
  const dt = Math.min(0.1, Math.max(0, rawDt));
  if (dt === 0) return session;

  const nextWifi = Math.max(0, session.wifiOutageTimer - dt);
  const nextAlerts = session.recentAlerts
    .map((a) => ({ ...a, ttl: a.ttl - dt }))
    .filter((a) => a.ttl > 0);
  const nextVip =
    session.vipSpotlight && session.vipSpotlight.ttl - dt > 0
      ? { ...session.vipSpotlight, ttl: session.vipSpotlight.ttl - dt }
      : null;

  if (
    nextWifi === session.wifiOutageTimer &&
    nextAlerts.length === session.recentAlerts.length &&
    nextAlerts.every((a, i) => a.ttl === session.recentAlerts[i].ttl) &&
    nextVip === session.vipSpotlight
  ) {
    return session;
  }

  return {
    ...session,
    wifiOutageTimer: nextWifi,
    recentAlerts: nextAlerts,
    vipSpotlight: nextVip,
  };
}
