import { getNextRank, getRankById, getRankForXp, getRankIndex } from '../engine/ranks';
import { EndingId, LocalizedText } from '../engine/types';
import {
  OfficeSimState,
  PerformanceGrade,
  ShiftEvaluation,
  UpgradeId,
  UpgradesState,
} from './types';

export interface UpgradeDef {
  id: UpgradeId;
  name: LocalizedText;
  effectSummary: LocalizedText;
  costs: [number, number, number];
  maxLevel: number;
}

export const DEFAULT_UPGRADES: UpgradesState = {
  keyboard: 0,
  sneakers: 0,
  chair: 0,
  privacy_screen: 0,
  cold_brew: 0,
};

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'keyboard',
    name: { vi: 'Bàn phím cơ Pro', en: 'Pro Mechanical Keyboard' },
    effectSummary: {
      vi: '+12% tốc độ hoàn thành việc mỗi cấp',
      en: '+12% task & KPI speed per level',
    },
    costs: [1_500_000, 3_500_000, 7_000_000],
    maxLevel: 3,
  },
  {
    id: 'sneakers',
    name: { vi: 'Giày chạy công sở', en: 'Ergo Office Sneakers' },
    effectSummary: {
      vi: '+10% tốc độ di chuyển mỗi cấp',
      en: '+10% movement speed per level',
    },
    costs: [1_200_000, 3_000_000, 6_000_000],
    maxLevel: 3,
  },
  {
    id: 'chair',
    name: { vi: 'Ghế công thái học', en: 'Ergonomic Chair' },
    effectSummary: {
      vi: '-14% tốc độ tăng Stress mỗi cấp',
      en: '-14% Stress gain per level',
    },
    costs: [1_800_000, 4_000_000, 8_000_000],
    maxLevel: 3,
  },
  {
    id: 'privacy_screen',
    name: { vi: 'Kính chống nhìn trộm', en: 'Privacy Screen Filter' },
    effectSummary: {
      vi: '-15% tốc độ tăng Nghi ngờ từ Sếp mỗi cấp',
      en: '-15% Boss suspicion gain per level',
    },
    costs: [2_000_000, 4_500_000, 9_000_000],
    maxLevel: 3,
  },
  {
    id: 'cold_brew',
    name: { vi: 'Bình Cold Brew', en: 'Cold Brew Flask' },
    effectSummary: {
      vi: '-14% hao Năng lượng & +15% hồi sức cà phê mỗi cấp',
      en: '-14% Energy drain & +15% coffee recovery per level',
    },
    costs: [1_500_000, 3_200_000, 6_500_000],
    maxLevel: 3,
  },
];

export function calculateCurrentSalaryVnd(rankId: string, raisePercent: number): number {
  const rank = getRankById(rankId);
  return Math.round(rank.baseSalaryVnd * (1 + raisePercent / 100));
}

export function evaluateShiftEnd(sim: OfficeSimState): ShiftEvaluation {
  const kpiRatio = sim.kpiCurrent / Math.max(1, sim.kpiTarget);

  let grade: PerformanceGrade = 'B';
  let xpGained = 45;
  let bonusRate = 0;
  let penaltyRate = 0;
  let warningDelta = 0;

  if (kpiRatio >= 1.35 && sim.caughtCount === 0 && sim.tasksFailed === 0) {
    grade = 'S';
    xpGained = 95;
    bonusRate = 0.3;
    warningDelta = sim.warnings > 0 ? -1 : 0;
  } else if (kpiRatio >= 1.15 && sim.caughtCount <= 1) {
    grade = 'A';
    xpGained = 70;
    bonusRate = 0.15;
    warningDelta = sim.warnings > 0 ? -1 : 0;
  } else if (kpiRatio >= 1.0) {
    grade = 'B';
    xpGained = 45;
    bonusRate = 0;
    warningDelta = 0;
  } else if (kpiRatio >= 0.7) {
    grade = 'C';
    xpGained = 15;
    penaltyRate = 0.25;
    warningDelta = 1;
  } else {
    grade = 'F';
    xpGained = 0;
    penaltyRate = 0.5;
    warningDelta = 2;
  }

  const currentMonthlyVnd = calculateCurrentSalaryVnd(sim.rankId, sim.raisePercent);
  // Each shift pays out 1/5 of monthly compensation so players earn meaningfully per day
  const basePayVnd = Math.round(currentMonthlyVnd / 5);
  const bonusPayVnd = Math.round(basePayVnd * bonusRate);
  const penaltyVnd = Math.round(basePayVnd * penaltyRate);
  const netPayVnd = Math.max(0, basePayVnd + bonusPayVnd - penaltyVnd);

  const newWarnings = Math.max(0, Math.min(3, sim.warnings + warningDelta));
  const fired = newWarnings >= 3;

  const totalXpAfter = sim.careerXp + xpGained;
  let newRankId = sim.rankId;
  let promoted = false;

  if (!fired && newWarnings < 2) {
    const xpRank = getRankForXp(totalXpAfter);
    if (getRankIndex(xpRank.id) > getRankIndex(sim.rankId)) {
      // Advance at most smoothly to earned rank
      newRankId = xpRank.id;
      promoted = true;
    } else {
      const next = getNextRank(sim.rankId);
      if (next && totalXpAfter >= next.requiredXp) {
        newRankId = next.id;
        promoted = true;
      }
    }
  }

  const raiseEligible =
    !fired &&
    newWarnings === 0 &&
    (grade === 'S' || grade === 'A') &&
    sim.day % 2 === 0;

  return {
    grade,
    kpiRatio,
    xpGained,
    basePayVnd,
    bonusPayVnd,
    penaltyVnd,
    netPayVnd,
    warningDelta,
    newWarnings,
    fired,
    promoted,
    previousRankId: sim.rankId,
    newRankId,
    raiseEligible,
  };
}

export type RaiseStrategy = 'safe' | 'bold' | 'wellness';

export interface RaiseResult {
  success: boolean;
  raiseAdded: number;
  energyBonus: number;
  stressRelief: number;
  suspicionPenalty: number;
  message: LocalizedText;
}

export function negotiateRaise(
  strategy: RaiseStrategy,
  grade: PerformanceGrade,
  rng: () => number = Math.random
): RaiseResult {
  if (strategy === 'safe') {
    return {
      success: true,
      raiseAdded: 8,
      energyBonus: 0,
      stressRelief: 0,
      suspicionPenalty: 0,
      message: {
        vi: 'Sếp Minh gật đầu: "Hợp lý! Anh duyệt tăng lương +8% vĩnh viễn cho em."',
        en: 'Boss Minh nods: "Fair deal! +8% permanent salary raise approved."',
      },
    };
  }

  if (strategy === 'wellness') {
    return {
      success: true,
      raiseAdded: 0,
      energyBonus: 100,
      stressRelief: 100,
      suspicionPenalty: 0,
      message: {
        vi: 'Sếp tặng voucher spa & ngày nghỉ hồi sức: Năng lượng 100%, Stress về mức tối thiểu!',
        en: 'Boss grants a wellness perk: 100% Energy and Stress reset for next shift!',
      },
    };
  }

  // Bold strategy
  const chance = grade === 'S' ? 0.85 : 0.65;
  if (rng() < chance) {
    return {
      success: true,
      raiseAdded: 18,
      energyBonus: 0,
      stressRelief: 0,
      suspicionPenalty: 0,
      message: {
        vi: 'Chốt deal thành công! Lương tăng vọt +18% nhờ thành tích xuất sắc!',
        en: 'Bold pitch worked! +18% permanent salary raise secured!',
      },
    };
  }

  return {
    success: false,
    raiseAdded: 0,
    energyBonus: 0,
    stressRelief: 0,
    suspicionPenalty: 15,
    message: {
      vi: 'Sếp hơi nhíu mày: "Chưa được đâu em, mai anh sẽ để ý kỹ hơn đấy!" (+15 Nghi ngờ đầu ca)',
      en: 'Boss frowns: "Too greedy! I will watch your desk closer tomorrow." (+15 starting suspicion)',
    },
  };
}

export function purchaseUpgrade(
  wallet: number,
  upgrades: UpgradesState,
  id: UpgradeId
): { ok: boolean; wallet: number; upgrades: UpgradesState; cost: number } {
  const def = UPGRADE_DEFS.find((u) => u.id === id);
  if (!def) {
    return { ok: false, wallet, upgrades, cost: 0 };
  }
  const currentLvl = upgrades[id] ?? 0;
  if (currentLvl >= def.maxLevel) {
    return { ok: false, wallet, upgrades, cost: 0 };
  }
  const cost = def.costs[currentLvl];
  if (wallet < cost) {
    return { ok: false, wallet, upgrades, cost };
  }
  return {
    ok: true,
    wallet: wallet - cost,
    upgrades: {
      ...upgrades,
      [id]: currentLvl + 1,
    },
    cost,
  };
}

/**
 * Evaluates milestone / positive endings earned upon completing a successful shift.
 */
export function evaluateMilestoneEndings(sim: OfficeSimState): EndingId[] {
  const kpiRatio = sim.kpiCurrent / Math.max(1, sim.kpiTarget);
  const unlocked: EndingId[] = [];

  if (kpiRatio >= 1.6 && sim.stress >= 70) {
    unlocked.push('kpi_high');
  }
  if (kpiRatio >= 1.0 && sim.stress <= 20 && sim.energy >= 65) {
    unlocked.push('sanity_high');
  }
  if (
    sim.lastEvaluation?.grade === 'S' &&
    sim.caughtCount === 0 &&
    sim.bossSuspicion <= 10
  ) {
    unlocked.push('boss_high');
  }
  if (sim.teamMorale >= 90 && sim.tasksCompleted >= 3) {
    unlocked.push('team_high');
  }

  return unlocked;
}
