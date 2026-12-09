import { describe, expect, it } from 'vitest';
import { formatSalary } from '../../engine/ranks';
import {
  calculateCurrentSalaryVnd,
  DEFAULT_UPGRADES,
  evaluateMilestoneEndings,
  evaluateShiftEnd,
  negotiateRaise,
  purchaseUpgrade,
} from '../careerSystem';
import { createShiftState, stepSimulation } from '../officeSimulation';

describe('Career Progression, Promotion, Firing & Upgrades', () => {
  it('evaluates Grade S with +30% bonus, +95 XP, and clears 1 HR warning', () => {
    const sim = {
      ...createShiftState(2),
      kpiCurrent: 150,
      kpiTarget: 100,
      caughtCount: 0,
      tasksFailed: 0,
      warnings: 1,
      careerXp: 40,
      rankId: 'intern',
    };

    const ev = evaluateShiftEnd(sim);
    expect(ev.grade).toBe('S');
    expect(ev.xpGained).toBe(95);
    expect(ev.bonusPayVnd).toBeGreaterThan(0);
    expect(ev.penaltyVnd).toBe(0);
    expect(ev.warningDelta).toBe(-1);
    expect(ev.newWarnings).toBe(0);
    expect(ev.fired).toBe(false);
    // 40 + 95 = 135 >= 100 -> Promoted to junior!
    expect(ev.promoted).toBe(true);
    expect(ev.newRankId).toBe('junior');
    // Even day + Grade S + 0 warnings -> Raise eligible!
    expect(ev.raiseEligible).toBe(true);
  });

  it('blocks promotion when on PIP (2 warnings) and fires at 3 strikes', () => {
    const pipSim = {
      ...createShiftState(3),
      kpiCurrent: 105,
      kpiTarget: 100,
      warnings: 2,
      careerXp: 120,
      rankId: 'intern',
    };
    const pipEval = evaluateShiftEnd(pipSim);
    expect(pipEval.grade).toBe('B');
    expect(pipEval.newWarnings).toBe(2);
    expect(pipEval.promoted).toBe(false);
    expect(pipEval.fired).toBe(false);

    // Grade C while on PIP (2/3) pushes warnings to 3/3 -> Fired!
    const firedSim = {
      ...pipSim,
      kpiCurrent: 75,
    };
    const firedEval = evaluateShiftEnd(firedSim);
    expect(firedEval.grade).toBe('C');
    expect(firedEval.newWarnings).toBe(3);
    expect(firedEval.fired).toBe(true);
  });

  it('calculates raise negotiation outcomes and salary formatting', () => {
    const safe = negotiateRaise('safe', 'A');
    expect(safe.success).toBe(true);
    expect(safe.raiseAdded).toBe(8);

    const boldWin = negotiateRaise('bold', 'S', () => 0.1);
    expect(boldWin.success).toBe(true);
    expect(boldWin.raiseAdded).toBe(18);

    const boldFail = negotiateRaise('bold', 'A', () => 0.99);
    expect(boldFail.success).toBe(false);
    expect(boldFail.raiseAdded).toBe(0);
    expect(boldFail.suspicionPenalty).toBe(15);

    const salary = calculateCurrentSalaryVnd('junior', 20);
    expect(salary).toBe(14_400_000);
    expect(formatSalary(salary, 'en')).toBe('$1,440');
    expect(formatSalary(salary, 'vi')).toContain('14');
  });

  it('purchases upgrades up to max level 3 and applies speed bonuses in simulation', () => {
    let wallet = 15_000_000;
    let upgrades = { ...DEFAULT_UPGRADES };

    for (let i = 0; i < 3; i++) {
      const res = purchaseUpgrade(wallet, upgrades, 'sneakers');
      expect(res.ok).toBe(true);
      wallet = res.wallet;
      upgrades = res.upgrades;
    }
    expect(upgrades.sneakers).toBe(3);

    // Level 4 is rejected
    const overMax = purchaseUpgrade(wallet, upgrades, 'sneakers');
    expect(overMax.ok).toBe(false);

    // Verify upgraded sneakers move further than Lv.0 in same time
    const slow = stepSimulation(createShiftState(1), 0.1, {
      moveX: 0,
      moveZ: 1,
      interact: false,
      sprint: false,
    });
    const fast = stepSimulation(
      createShiftState(1, { upgrades: { ...DEFAULT_UPGRADES, sneakers: 3 } }),
      0.1,
      { moveX: 0, moveZ: 1, interact: false, sprint: false }
    );
    expect(fast.player.z).toBeGreaterThan(slow.player.z);
  });

  it('evaluates all 4 milestone endings on day_complete', () => {
    const base = createShiftState(2);

    const kpiHigh = evaluateMilestoneEndings({
      ...base,
      kpiCurrent: base.kpiTarget * 1.65,
      stress: 75,
    });
    expect(kpiHigh).toContain('kpi_high');

    const sanityHigh = evaluateMilestoneEndings({
      ...base,
      kpiCurrent: base.kpiTarget * 1.1,
      stress: 15,
      energy: 75,
    });
    expect(sanityHigh).toContain('sanity_high');

    const bossHigh = evaluateMilestoneEndings({
      ...base,
      caughtCount: 0,
      bossSuspicion: 5,
      lastEvaluation: {
        grade: 'S',
        kpiRatio: 1.4,
        xpGained: 95,
        basePayVnd: 1_200_000,
        bonusPayVnd: 360_000,
        penaltyVnd: 0,
        netPayVnd: 1_560_000,
        warningDelta: 0,
        newWarnings: 0,
        fired: false,
        promoted: false,
        previousRankId: 'intern',
        newRankId: 'intern',
        raiseEligible: true,
      },
    });
    expect(bossHigh).toContain('boss_high');

    const teamHigh = evaluateMilestoneEndings({
      ...base,
      teamMorale: 92,
      tasksCompleted: 4,
    });
    expect(teamHigh).toContain('team_high');
  });
});
