import { describe, expect, it } from 'vitest';
import { createShiftState } from '../../game3d/officeSimulation';
import {
  applyWorkPhaseTick,
  completeWorkdayToEvening,
  createInitialLifeState,
  formatClock,
  getEnvironmentForPhase,
  getOutfitModeForLife,
  HOME_SPOTS,
  performLifeAction,
  startLifeAction,
  stepLifeRealtime,
} from '../lifeEngine';
import {
  ADS_CAMPAIGN_CASES,
  CONTENT_BRIEF_CASES,
  DEBUG_PUZZLES,
  EXPENSE_CLAIM_CASES,
  OPS_INCIDENT_CASES,
  PR_REVIEW_CASES,
  SOCIAL_PR_CASES,
  VAT_INVOICE_CASES,
} from '../professionTasks';
import type { LifeState } from '../types';
import {
  generateAdsCampaignRound,
  generateCodeBugRound,
  generateExpenseVoucherRound,
  generateModerationRound,
  generateServerRackRound,
  generateVatInvoiceRound,
} from '../workMiniGames';

describe('24-Hour Life & Career Engine', () => {
  it('simulates full 24h cycle from 06:30 wake-up through commute, work, lunch, OT, dinner, and sleep into Day 2', () => {
    let sim = createShiftState(1, { wallet: 500_000 });
    let life = createInitialLifeState('engineering');

    expect(formatClock(life.dayMinutes)).toBe('06:30');
    expect(getEnvironmentForPhase(life.phase)).toBe('home');

    // Morning routine: brush teeth + shower + cook noodles -> leave home
    ({ sim, life } = performLifeAction(sim, life, 'brush_wash'));
    expect(life.hygiene).toBeGreaterThan(75);
    // Repeated one-time action in same phase is ignored
    const dupRes = performLifeAction(sim, life, 'brush_wash');
    expect(dupRes.life.dayMinutes).toBe(life.dayMinutes);

    ({ sim, life } = performLifeAction(sim, life, 'cook_noodles'));
    expect(sim.wallet).toBe(485_000);
    expect(life.ateBreakfast).toBe(true);
    ({ sim, life } = performLifeAction(sim, life, 'leave_home'));
    expect(life.phase).toBe('commute_street');
    expect(getEnvironmentForPhase(life.phase)).toBe('street');

    // Already ate breakfast at home -> street breakfast options must be blocked!
    const walletBeforeBanhMi = sim.wallet;
    const hungerBeforeBanhMi = life.hunger;
    const secondBreakfast = performLifeAction(sim, life, 'buy_banh_mi');
    expect(secondBreakfast.sim.wallet).toBe(walletBeforeBanhMi);
    expect(secondBreakfast.life.hunger).toBe(hungerBeforeBanhMi);
    expect(secondBreakfast.life.lastActionFeedback?.tone).toBe('warn');

    // Street: grab coffee -> second coffee blocked -> ride motorbike -> arrive at office on time (< 08:30)
    ({ sim, life } = performLifeAction(sim, life, 'buy_street_coffee'));
    expect(life.hasCoffeeBuff).toBe(true);
    const secondCoffee = performLifeAction(sim, life, 'buy_specialty_coffee');
    expect(secondCoffee.sim.wallet).toBe(sim.wallet);
    ({ sim, life } = performLifeAction(sim, life, 'commute_motorbike'));
    expect(life.phase).toBe('work_morning');
    expect(sim.viewMode).toBe('roam');
    expect(life.lateMinutes).toBe(0);
    expect(sim.kpiCurrent).toBe(6);
    expect(getEnvironmentForPhase(life.phase)).toBe('office');

    // Advance morning shift until 12:00 -> lunch_break
    let lunchTransitioned = false;
    for (let i = 0; i < 90; i++) {
      const tick = applyWorkPhaseTick(sim, life, 1);
      sim = tick.sim;
      life = tick.life;
      if (tick.transition === 'lunch') {
        lunchTransitioned = true;
        break;
      }
    }
    expect(lunchTransitioned).toBe(true);
    expect(life.phase).toBe('lunch_break');

    // Lunch break: eat cơm tấm -> hotpot blocked -> power nap -> start afternoon
    ({ sim, life } = performLifeAction(sim, life, 'eat_com_tam'));
    expect(life.ateLunch).toBe(true);
    const secondLunch = performLifeAction(sim, life, 'eat_team_hotpot');
    expect(secondLunch.sim.wallet).toBe(sim.wallet);
    ({ sim, life } = performLifeAction(sim, life, 'power_nap'));
    ({ sim, life } = performLifeAction(sim, life, 'start_afternoon'));
    expect(life.phase).toBe('work_afternoon');
    expect(sim.viewMode).toBe('roam');

    // Clock out cleanly at 18:00 with KPI met
    sim = { ...sim, kpiCurrent: sim.kpiTarget + 20 };
    ({ sim, life } = completeWorkdayToEvening(sim, life, 1080));
    expect(life.phase).toBe('evening_home');
    expect(getEnvironmentForPhase(life.phase)).toBe('home');
    expect(sim.lastEvaluation?.grade).toBeTruthy();

    // Evening: prep lunchbox for tomorrow + self study + sleep early -> Day 2 with 95% energy & lunchbox ready
    ({ sim, life } = performLifeAction(sim, life, 'prep_lunchbox'));
    expect(life.broughtLunch).toBe(true);
    const xpBeforeStudy = sim.careerXp;
    ({ sim, life } = performLifeAction(sim, life, 'self_study'));
    expect(sim.careerXp).toBe(xpBeforeStudy + 25);

    const sleepRes = performLifeAction(sim, life, 'sleep_next_day');
    expect(sleepRes.dayAdvanced).toBe(true);
    expect(sleepRes.sim.day).toBe(2);
    expect(sleepRes.sim.energy).toBe(95);
    expect(sleepRes.life.phase).toBe('morning_home');
    expect(sleepRes.life.dayMinutes).toBe(390);
    expect(sleepRes.life.broughtLunch).toBe(true);
  });

  it('rejects purchases when wallet has insufficient funds and penalizes late clock-ins', () => {
    const poorSim = createShiftState(1, { wallet: 5_000 });
    const streetLife = {
      ...createInitialLifeState('finance'),
      phase: 'commute_street' as const,
      dayMinutes: 515, // 08:35 already late
    };

    const failPho = performLifeAction(poorSim, streetLife, 'buy_pho');
    expect(failPho.sim.wallet).toBe(5_000);
    expect(failPho.life.lastActionFeedback?.tone).toBe('bad');

    // Take bus (+35m -> 09:10, 40m late!)
    const richSim = createShiftState(1, { wallet: 200_000 });
    const lateArrive = performLifeAction(richSim, streetLife, 'commute_bus');
    expect(lateArrive.life.lateMinutes).toBe(40);
    expect(lateArrive.sim.bossSuspicion).toBeGreaterThan(richSim.bossSuspicion);
    expect(lateArrive.sim.wallet).toBe(200_000 - 7_000 - 50_000);
  });

  it('provides distinct populated task datasets for all 3 professions', () => {
    expect(DEBUG_PUZZLES.length).toBeGreaterThanOrEqual(8);
    expect(PR_REVIEW_CASES.length).toBeGreaterThanOrEqual(6);
    expect(OPS_INCIDENT_CASES.length).toBeGreaterThanOrEqual(4);

    expect(VAT_INVOICE_CASES.length).toBeGreaterThanOrEqual(6);
    expect(EXPENSE_CLAIM_CASES.length).toBeGreaterThanOrEqual(4);

    expect(ADS_CAMPAIGN_CASES.length).toBeGreaterThanOrEqual(3);
    expect(CONTENT_BRIEF_CASES.length).toBeGreaterThanOrEqual(3);
    expect(SOCIAL_PR_CASES.length).toBeGreaterThanOrEqual(2);
  });

  it('starts lying in bed at 06:30, ticks clock continuously, walks 3D actor to mirror, and transitions lunch at 13:30', () => {
    let sim = createShiftState(1, { wallet: 500_000 });
    let life = createInitialLifeState('marketing');

    expect(life.actor.pose).toBe('sleep');
    expect(life.actor.x).toBe(HOME_SPOTS.bed_sleep.x);
    expect(life.actor.z).toBe(HOME_SPOTS.bed_sleep.z);

    // Real-time clock ticks even while idle
    const beforeMin = life.dayMinutes;
    const idleRes = stepLifeRealtime(sim, life, 2.0);
    sim = idleRes.sim;
    life = idleRes.life;
    expect(life.dayMinutes).toBeGreaterThan(beforeMin);

    // Starting brush_wash stands character up beside bed & starts walking toward mirror
    const started = startLifeAction(sim, life, 'brush_wash');
    sim = started.sim;
    life = started.life;
    expect(life.activeAction?.actionId).toBe('brush_wash');
    expect(life.activeAction?.stage).toBe('walking');
    expect(life.actor.pose).toBe('walk');

    const hygieneBefore = life.hygiene;
    let completed = false;
    for (let i = 0; i < 80; i++) {
      const res = stepLifeRealtime(sim, life, 0.05);
      sim = res.sim;
      life = res.life;
      if (res.completedActionId === 'brush_wash') {
        completed = true;
        break;
      }
    }
    expect(completed).toBe(true);
    expect(life.hygiene).toBe(hygieneBefore + 28);
    expect(life.actor.pose).toBe('stand');
    expect(life.activeAction).toBeNull();

    // Lunch break auto-transitions to work_afternoon when real-time clock reaches 13:30 (810)
    const lunchLife = {
      ...life,
      phase: 'lunch_break' as const,
      dayMinutes: 809.95,
      activeAction: null,
    };
    const afterLunchTick = stepLifeRealtime(sim, lunchLife, 0.1);
    expect(afterLunchTick.life.phase).toBe('work_afternoon');
  });

  it('switches outfits realistically between home pajamas at home and work attire outside/after showering', () => {
    let sim = createShiftState(1, { wallet: 500_000 });
    let life = createInitialLifeState('engineering');

    expect(getOutfitModeForLife(life)).toBe('home_pajamas');

    // Brushing teeth still keeps home pajamas on
    ({ sim, life } = performLifeAction(sim, life, 'brush_wash'));
    expect(getOutfitModeForLife(life)).toBe('home_pajamas');

    // Shower & Dress Sharp switches into work attire
    ({ sim, life } = performLifeAction(sim, life, 'shower_dress'));
    expect(getOutfitModeForLife(life)).toBe('office_work');

    // Outside & at office stay in work attire
    ({ sim, life } = performLifeAction(sim, life, 'leave_home'));
    expect(getOutfitModeForLife(life)).toBe('office_work');

    // Returning home at 18:00 stays in work attire until taking an evening shower
    sim = { ...sim, kpiCurrent: sim.kpiTarget };
    ({ sim, life } = completeWorkdayToEvening(sim, life, 1080));
    expect(getOutfitModeForLife(life)).toBe('office_work');

    ({ sim, life } = performLifeAction(sim, life, 'evening_shower'));
    expect(getOutfitModeForLife(life)).toBe('home_pajamas');
  });

  it('walks smoothly during lunch break without teleporting back to start position', () => {
    let sim = {
      ...createShiftState(1, { wallet: 500_000 }),
      player: { ...createShiftState(1).player, x: -5.5, z: 3.2 },
    };
    let life: LifeState = {
      ...createInitialLifeState('engineering'),
      phase: 'work_morning',
      dayMinutes: 719,
    };

    // Transition 12:00 -> lunch_break syncs life.actor to sim.player
    const tick = applyWorkPhaseTick(sim, life, 1);
    expect(tick.transition).toBe('lunch');
    sim = tick.sim;
    life = tick.life;
    expect(life.actor.x).toBe(sim.player.x);
    expect(life.actor.z).toBe(sim.player.z);

    // Selecting lunch walks (NOT instantTeleport) from desk to pantry & keeps sim.player synced
    const started = startLifeAction(sim, life, 'eat_com_tam');
    sim = started.sim;
    life = started.life;
    expect(life.activeAction?.stage).toBe('walking');

    let finished = false;
    for (let i = 0; i < 120; i++) {
      const step = stepLifeRealtime(sim, life, 0.05);
      sim = step.sim;
      life = step.life;
      if (step.completedActionId === 'eat_com_tam') {
        finished = true;
        break;
      }
    }
    expect(finished).toBe(true);
    expect(life.ateLunch).toBe(true);
    expect(life.actor.x).toBeCloseTo(-7.8, 1);
    expect(life.actor.z).toBeCloseTo(-4.4, 1);
    expect(sim.player.x).toBeCloseTo(life.actor.x, 2);
    expect(sim.player.z).toBeCloseTo(life.actor.z, 2);
  });

  it('generates valid solvable rounds across all procedural workstation mini-games', () => {
    for (let i = 0; i < 10; i++) {
      const bug = generateCodeBugRound();
      expect(bug.lines.length).toBeGreaterThanOrEqual(4);
      expect(bug.buggyLineIndex).toBeGreaterThanOrEqual(0);
      expect(bug.buggyLineIndex).toBeLessThan(bug.lines.length);

      const srv = generateServerRackRound();
      expect(srv.nodes.length).toBe(9);
      expect(srv.nodes.filter((n) => n.hot).length).toBe(srv.hotCount);
      expect(srv.hotCount).toBeGreaterThanOrEqual(2);

      const vat = generateVatInvoiceRound();
      expect(vat.subtotalVnd).toBeGreaterThan(0);

      const exp = generateExpenseVoucherRound();
      expect(exp.amountVnd).toBeGreaterThan(0);

      const ads = generateAdsCampaignRound();
      expect(ads.ads.length).toBe(4);
      expect(ads.ads.some((a) => a.roas < 2.0)).toBe(true);
      expect(ads.ads.some((a) => a.roas >= 2.0)).toBe(true);

      const mod = generateModerationRound();
      expect(mod.comments.length).toBe(4);
      expect(mod.comments.filter((c) => c.isSpam).length).toBe(mod.spamCount);
    }
  });
});
