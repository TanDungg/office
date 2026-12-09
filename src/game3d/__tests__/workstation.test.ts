import { describe, expect, it } from 'vitest';
import { STATIONS } from '../officeLayout';
import {
  applyChillAction,
  applyCoffeeBrewResult,
  applyWorkResult,
  createShiftState,
  stepSimulation,
} from '../officeSimulation';
import { OfficeSimState } from '../types';
import {
  CHAT_INTERRUPTS,
  CHILL_POSTS,
  DEBUG_PUZZLES,
  EMAIL_CASES,
  generateSpreadsheetPuzzle,
} from '../workTasksData';

describe('Workstation Content & Procedural Puzzles', () => {
  it('validates all Email, Debug, Chat, and ChillFeed bilingual data', () => {
    expect(EMAIL_CASES.length).toBeGreaterThanOrEqual(12);
    for (const mail of EMAIL_CASES) {
      expect(mail.fromEmail).toContain('@');
      expect(mail.subject.vi.length).toBeGreaterThan(0);
      expect(mail.subject.en.length).toBeGreaterThan(0);
      expect(mail.clue.vi.length).toBeGreaterThan(0);
      expect(mail.clue.en.length).toBeGreaterThan(0);
    }

    expect(DEBUG_PUZZLES.length).toBeGreaterThanOrEqual(10);
    for (const dbg of DEBUG_PUZZLES) {
      expect(dbg.codeLines.length).toBeGreaterThan(0);
      expect(dbg.options.filter((o) => o.isCorrect).length).toBe(1);
    }

    expect(CHAT_INTERRUPTS.length).toBeGreaterThanOrEqual(6);
    expect(CHILL_POSTS.length).toBeGreaterThanOrEqual(6);
  });

  it('generates valid 4-row spreadsheet audit puzzles with 1 buggy row and 1 correct fix', () => {
    for (let i = 0; i < 15; i++) {
      const puzzle = generateSpreadsheetPuzzle();
      expect(puzzle.rows.length).toBe(4);
      const buggyRows = puzzle.rows.filter((r) => r.isBuggy);
      expect(buggyRows.length).toBe(1);
      expect(buggyRows[0].displayedDiff).not.toBe(buggyRows[0].expectedDiff);
      expect(puzzle.options.filter((o) => o.isCorrect).length).toBe(1);
      const correctOpt = puzzle.options.find((o) => o.isCorrect)!;
      expect(correctOpt.value).toBe(buggyRows[0].expectedDiff);
    }
  });
});

describe('Desk Stealth (Alt+Tab) & Workstation Mechanics', () => {
  it('catches player on ChillFeed when Boss is behind desk, and clears suspicion on Alt+Tab to Excel', () => {
    const base = {
      ...createShiftState(1),
      viewMode: 'desk' as const,
      activeApp: 'chill' as const,
      bossSuspicion: 20,
    };

    // Move Boss Minh right behind my_desk
    const bossBehind = base.npcs.map((n) =>
      n.isBoss
        ? {
            ...n,
            x: STATIONS.my_desk.x + 1.5,
            z: STATIONS.my_desk.z - 1.5,
            pauseTimer: 2,
          }
        : n
    );

    const caught = stepSimulation(
      { ...base, npcs: bossBehind },
      0.08,
      { moveX: 0, moveZ: 0, interact: false, sprint: false }
    );
    expect(caught.bossBehindDesk).toBe(true);
    expect(caught.bossSuspicion).toBeGreaterThan(20);

    // Hit Alt+Tab -> activeApp becomes 'excel' -> Boss sees working & suspicion drops
    const altTabbed = stepSimulation(
      { ...caught, activeApp: 'excel' },
      0.08,
      { moveX: 0, moveZ: 0, interact: false, sprint: false }
    );
    expect(altTabbed.bossSuspicion).toBeLessThan(caught.bossSuspicion);
  });

  it('applies work results, chill action, and coffee pour mini-game outcomes', () => {
    const start = {
      ...createShiftState(1),
      viewMode: 'desk' as const,
      stress: 55,
      energy: 40,
    };

    const solved = applyWorkResult(start, {
      correct: true,
      kpiGain: 20,
      scoreGain: 150,
      toastText: { vi: 'OK', en: 'OK' },
    });
    expect(solved.kpiCurrent).toBeGreaterThanOrEqual(20);
    expect(solved.tasksCompleted).toBe(start.tasksCompleted + 1);
    expect(solved.combo).toBe(1);

    const chilled = applyChillAction(solved);
    expect(chilled.stress).toBeLessThan(solved.stress);

    const perfectBrew = applyCoffeeBrewResult(chilled, 'perfect');
    expect(perfectBrew.energy).toBeGreaterThan(chilled.energy);
    expect(perfectBrew.stress).toBeLessThan(chilled.stress);
  });

  it('does not expire roaming tasks or spike stress in background while seated in desk mode', () => {
    let sim: OfficeSimState = {
      ...createShiftState(1),
      viewMode: 'desk',
      activeApp: 'mail',
    };
    const startStress = sim.stress;
    const startFailed = sim.tasksFailed;

    // Simulate 30 seconds seated at desk working normally
    for (let i = 0; i < 300; i++) {
      sim = stepSimulation(sim, 0.1, {
        moveX: 0,
        moveZ: 0,
        interact: false,
        sprint: false,
      });
    }

    expect(sim.tasksFailed).toBe(startFailed);
    expect(sim.stress).toBe(startStress);
  });
});
