import { describe, expect, it } from 'vitest';
import { OBSTACLES, PLAYER_RADIUS, STATIONS } from '../officeLayout';
import {
  activateEspresso,
  activateFakeExcel,
  activateTeamBackup,
  applyLoungeChillResult,
  createShiftState,
  isPointInBossVision,
  reviveShift,
  stepSimulation,
} from '../officeSimulation';

describe('3D Office Simulation Engine', () => {
  it('initializes shift at Day 1 with starter tasks and valid player spawn', () => {
    const state = createShiftState(1, undefined, () => 0.1);
    expect(state.day).toBe(1);
    expect(state.status).toBe('playing');
    expect(state.activeTasks.length).toBeGreaterThanOrEqual(1);
    expect(state.kpiTarget).toBe(80);
    expect(state.skills).toEqual({ espresso: 2, fakeExcel: 2, teamBackup: 1 });
  });

  it('moves player smoothly and respects obstacle / boundary limits', () => {
    let state = createShiftState(1);
    const startX = state.player.x;
    const startZ = state.player.z;

    // Walk toward open aisle (+Z)
    for (let i = 0; i < 10; i++) {
      state = stepSimulation(state, 0.05, {
        moveX: 0,
        moveZ: 1,
        interact: false,
        sprint: false,
      });
    }
    expect(state.player.z).toBeGreaterThan(startZ);
    expect(state.player.x).toBeCloseTo(startX, 2);

    // Attempt to walk past world boundary (-X)
    for (let i = 0; i < 120; i++) {
      state = stepSimulation(state, 0.05, {
        moveX: -1,
        moveZ: 0,
        interact: false,
        sprint: false,
      });
    }
    expect(state.player.x).toBeGreaterThanOrEqual(-11.5);
  });

  it('completes active task when interacting at its station and awards KPI + score', () => {
    let state = createShiftState(1, undefined, () => 0);
    // Place player right at my_desk where the first starter task lives
    state = {
      ...state,
      player: {
        ...state.player,
        x: STATIONS.my_desk.x,
        z: STATIONS.my_desk.z,
      },
    };
    const initialTasks = state.tasksCompleted;

    // Hold interact for ~3 seconds
    for (let i = 0; i < 65; i++) {
      state = stepSimulation(state, 0.05, {
        moveX: 0,
        moveZ: 0,
        interact: true,
        sprint: false,
      });
    }

    expect(state.tasksCompleted).toBeGreaterThan(initialTasks);
    expect(state.kpiCurrent).toBeGreaterThan(0);
    expect(state.score).toBeGreaterThan(0);
  });

  it('detects slacking in Boss Minh vision cone and prevents detection under Fake Excel cloak', () => {
    let state = createShiftState(1);
    const boss = state.npcs.find((n) => n.isBoss)!;
    // Place player directly in front of Boss at coffee_bar slacking
    const forwardX = Math.sin(boss.rotY);
    const forwardZ = Math.cos(boss.rotY);

    const spottedState = {
      ...state,
      player: {
        ...state.player,
        x: boss.x + forwardX * 2.5,
        z: boss.z + forwardZ * 2.5,
      },
    };

    expect(isPointInBossVision(boss, spottedState.player.x, spottedState.player.z)).toBe(true);

    const afterSpotted = stepSimulation(spottedState, 0.08, {
      moveX: 0,
      moveZ: 0,
      interact: false,
      sprint: false,
    });
    expect(afterSpotted.bossSuspicion).toBeGreaterThan(spottedState.bossSuspicion);

    // Activate Fake Excel stealth cloak -> suspicion drops and does not rise
    const cloaked = activateFakeExcel(afterSpotted);
    const afterCloak = stepSimulation(cloaked, 0.08, {
      moveX: 0,
      moveZ: 0,
      interact: false,
      sprint: false,
    });
    expect(afterCloak.bossSuspicion).toBeLessThanOrEqual(cloaked.bossSuspicion);
  });

  it('activates Espresso and Team Backup skills properly', () => {
    let state = createShiftState(1);
    state = { ...state, energy: 40, stress: 50 };
    const afterEspresso = activateEspresso(state);
    expect(afterEspresso.energy).toBe(75);
    expect(afterEspresso.stress).toBe(40);
    expect(afterEspresso.skills.espresso).toBe(1);
    expect(afterEspresso.player.sprintBoostTimer).toBeGreaterThan(0);

    const beforeDone = afterEspresso.tasksCompleted;
    const afterBackup = activateTeamBackup(afterEspresso);
    expect(afterBackup.tasksCompleted).toBe(beforeDone + 1);
    expect(afterBackup.skills.teamBackup).toBe(0);
  });

  it('transitions to day_complete when KPI target met at shift end, or game_over when missed, and supports revive', () => {
    const base = createShiftState(1);

    // Case A: KPI met at 18:00 -> day_complete
    const metState = stepSimulation(
      {
        ...base,
        kpiCurrent: base.kpiTarget + 10,
        shiftSeconds: base.shiftDuration - 0.02,
      },
      0.05,
      { moveX: 0, moveZ: 0, interact: false, sprint: false }
    );
    expect(metState.status).toBe('day_complete');

    // Case B: KPI missed while already on PIP/warnings -> 3/3 strikes -> game_over ('kpi_low') -> revive adds overtime
    const missedState = stepSimulation(
      {
        ...base,
        warnings: 2,
        kpiCurrent: 20,
        shiftSeconds: base.shiftDuration - 0.02,
      },
      0.05,
      { moveX: 0, moveZ: 0, interact: false, sprint: false }
    );
    expect(missedState.status).toBe('game_over');
    expect(missedState.gameOverEnding).toBe('kpi_low');

    const revived = reviveShift(missedState);
    expect(revived.status).toBe('playing');
    expect(revived.reviveUsed).toBe(true);
    expect(revived.shiftSeconds).toBeLessThan(revived.shiftDuration);
  });

  it('triggers mid-shift dynamic events, keeps NPCs out of desks, and applies lounge chill', () => {
    let state = {
      ...createShiftState(1, undefined, () => 0.1),
      shiftSeconds: 33.98,
    };
    state = stepSimulation(
      state,
      0.05,
      { moveX: 0, moveZ: 0, interact: false, sprint: false },
      () => 0.1
    );
    expect(state.triggeredEvents).toBe(1);
    expect(state.activeShiftEvent?.id).toBe('rush_hour');

    // Step NPCs for 40 ticks and ensure no NPC clips deep into any desk obstacle box
    for (let i = 0; i < 40; i++) {
      state = stepSimulation(state, 0.08, {
        moveX: 0,
        moveZ: 0,
        interact: false,
        sprint: false,
      });
    }
    for (const npc of state.npcs) {
      for (const box of OBSTACLES) {
        const insideDeep =
          npc.x > box.minX + PLAYER_RADIUS * 0.2 &&
          npc.x < box.maxX - PLAYER_RADIUS * 0.2 &&
          npc.z > box.minZ + PLAYER_RADIUS * 0.2 &&
          npc.z < box.maxZ - PLAYER_RADIUS * 0.2;
        expect(insideDeep).toBe(false);
      }
    }

    const stressed = { ...state, stress: 60, energy: 40, teamMorale: 70 };
    const chilled = applyLoungeChillResult(stressed, 'zen');
    expect(chilled.stress).toBe(32);
    expect(chilled.energy).toBe(52);
    expect(chilled.teamMorale).toBe(76);
  });
});
