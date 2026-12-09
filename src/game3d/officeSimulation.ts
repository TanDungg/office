import { getRankIndex } from '../engine/ranks';
import { LocalizedText } from '../engine/types';
import { DEFAULT_UPGRADES, evaluateShiftEnd } from './careerSystem';
import {
  NPC_BLUEPRINTS,
  OBSTACLES,
  PLAYER_RADIUS,
  STATION_LIST,
  STATIONS,
  WORLD_HALF_D,
  WORLD_HALF_W,
} from './officeLayout';
import {
  ActiveTask,
  NpcState,
  OfficeSimState,
  Saved3DProgress,
  SimInput,
  StationId,
  TaskType,
  UpgradesState,
} from './types';

export const SHIFT_DURATION_SECONDS = 110;
const BASE_PLAYER_SPEED = 5.4;
const SPRINT_MULTIPLIER = 1.45;
const SKILL_SPRINT_MULTIPLIER = 1.3;

interface TaskTemplate {
  type: TaskType;
  stationId: StationId;
  title: LocalizedText;
  maxTime: number;
  kpiReward: number;
  scoreReward: number;
  urgent: boolean;
}

const TASK_TEMPLATES: TaskTemplate[] = [
  {
    type: 'code_kpi',
    stationId: 'my_desk',
    title: { vi: 'Hoàn thành Sprint KPI', en: 'Ship Sprint Feature' },
    maxTime: 24,
    kpiReward: 22,
    scoreReward: 150,
    urgent: false,
  },
  {
    type: 'fix_intern_bug',
    stationId: 'intern_desk',
    title: { vi: 'Cứu Nam xóa nhầm DB!', en: 'Fix Intern Staging Wipe!' },
    maxTime: 19,
    kpiReward: 26,
    scoreReward: 220,
    urgent: true,
  },
  {
    type: 'print_report',
    stationId: 'printer',
    title: { vi: 'In gấp báo cáo tài chính', en: 'Print Finance Report' },
    maxTime: 22,
    kpiReward: 20,
    scoreReward: 140,
    urgent: false,
  },
  {
    type: 'deliver_boss',
    stationId: 'boss_office',
    title: { vi: 'Nộp Slide Pitch cho Sếp', en: 'Deliver Pitch Deck' },
    maxTime: 20,
    kpiReward: 28,
    scoreReward: 240,
    urgent: true,
  },
  {
    type: 'client_meeting',
    stationId: 'meeting_room',
    title: { vi: 'Họp gấp với Khách VIP', en: 'VIP Client Sync' },
    maxTime: 21,
    kpiReward: 25,
    scoreReward: 200,
    urgent: false,
  },
];

let toastSeq = 1;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function collidesWithObstacles(x: number, z: number): boolean {
  if (
    x < -WORLD_HALF_W + PLAYER_RADIUS ||
    x > WORLD_HALF_W - PLAYER_RADIUS ||
    z < -WORLD_HALF_D + PLAYER_RADIUS ||
    z > WORLD_HALF_D - PLAYER_RADIUS
  ) {
    return true;
  }

  for (const box of OBSTACLES) {
    const closestX = clamp(x, box.minX, box.maxX);
    const closestZ = clamp(z, box.minZ, box.maxZ);
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS) {
      return true;
    }
  }
  return false;
}

function moveWithSlide(
  currX: number,
  currZ: number,
  dx: number,
  dz: number
): { x: number; z: number } {
  let nextX = currX + dx;
  if (collidesWithObstacles(nextX, currZ)) {
    nextX = currX;
  }
  let nextZ = currZ + dz;
  if (collidesWithObstacles(nextX, nextZ)) {
    nextZ = currZ;
  }
  return { x: nextX, z: nextZ };
}

export function isPointInBossVision(boss: NpcState, px: number, pz: number): boolean {
  if (!boss.isBoss || boss.visionRange <= 0) return false;
  const dx = px - boss.x;
  const dz = pz - boss.z;
  const distSq = dx * dx + dz * dz;
  if (distSq > boss.visionRange * boss.visionRange) return false;
  if (distSq < 0.0001) return true;

  const forwardX = Math.sin(boss.rotY);
  const forwardZ = Math.cos(boss.rotY);
  const dist = Math.sqrt(distSq);
  const dot = (dx / dist) * forwardX + (dz / dist) * forwardZ;
  const cosLimit = Math.cos(boss.visionHalfAngle);
  return dot >= cosLimit;
}

function spawnTask(
  state: OfficeSimState,
  preferredStation?: StationId,
  rng: () => number = Math.random
): ActiveTask | null {
  const occupied = new Set(state.activeTasks.map((t) => t.stationId));
  let candidates = TASK_TEMPLATES.filter((t) => !occupied.has(t.stationId));
  if (preferredStation) {
    const exact = candidates.filter((t) => t.stationId === preferredStation);
    if (exact.length > 0) candidates = exact;
  }
  if (candidates.length === 0) return null;

  const picked = candidates[Math.floor(rng() * candidates.length) % candidates.length];
  const daySpeedScale = Math.max(0.75, 1 - (state.day - 1) * 0.04);
  const maxTime = Math.round(picked.maxTime * daySpeedScale);
  state.taskCounter += 1;

  return {
    id: `task_${state.day}_${state.taskCounter}`,
    type: picked.type,
    stationId: picked.stationId,
    title: picked.title,
    progress: 0,
    timeLeft: maxTime,
    maxTime,
    kpiReward: picked.kpiReward,
    scoreReward: picked.scoreReward,
    urgent: picked.urgent,
  };
}

function findNearbyStation(px: number, pz: number): StationId | null {
  let closest: StationId | null = null;
  let closestDistSq = Infinity;

  for (const st of STATION_LIST) {
    const dx = px - st.x;
    const dz = pz - st.z;
    const distSq = dx * dx + dz * dz;
    if (distSq <= st.interactRadius * st.interactRadius && distSq < closestDistSq) {
      closest = st.id;
      closestDistSq = distSq;
    }
  }
  return closest;
}

export function createShiftState(
  day = 1,
  carryOver?: Partial<Saved3DProgress>,
  rng: () => number = Math.random
): OfficeSimState {
  const rankId = carryOver?.rankId ?? 'intern';
  const rankIdx = getRankIndex(rankId);
  const warnings = carryOver?.warnings ?? 0;
  const upgrades: UpgradesState = {
    ...DEFAULT_UPGRADES,
    ...(carryOver?.upgrades ?? {}),
  };

  // Director perk reduces Boss vision range by 18%
  const bossVisionScale = rankIdx >= 5 ? 0.82 : 1;

  const npcs: NpcState[] = NPC_BLUEPRINTS.map((bp) => {
    const first = bp.waypoints[0];
    const second = bp.waypoints[1] ?? first;
    const rotY = Math.atan2(second.x - first.x, second.z - first.z);
    return {
      id: bp.id,
      x: first.x,
      z: first.z,
      rotY,
      speed: bp.isBoss ? bp.speed + Math.min(1.4, (day - 1) * 0.14) : bp.speed,
      isBoss: bp.isBoss,
      waypoints: bp.waypoints,
      waypointIndex: 1 % bp.waypoints.length,
      pauseTimer: 0,
      visionRange: bp.isBoss ? bp.visionRange * bossVisionScale : bp.visionRange,
      visionHalfAngle: bp.visionHalfAngle,
      alertState: 'calm',
      walkCycle: 0,
    };
  });

  const baseTarget = 80 + (day - 1) * 20;
  // PIP (2 warnings) imposes +10% KPI target pressure
  const kpiTarget = warnings >= 2 ? Math.round(baseTarget * 1.1) : baseTarget;
  const startSuspicion = clamp(8 + (carryOver?.startingSuspicionPenalty ?? 0), 0, 75);

  const state: OfficeSimState = {
    day,
    shiftSeconds: 0,
    shiftDuration: SHIFT_DURATION_SECONDS,
    score: carryOver?.score ?? 0,
    kpiCurrent: 0,
    kpiTarget,
    energy: carryOver?.energy !== undefined ? clamp(carryOver.energy + 25, 45, 100) : 95,
    stress: carryOver?.stress !== undefined ? clamp(carryOver.stress - 20, 5, 70) : 12,
    bossSuspicion: startSuspicion,
    teamMorale: carryOver?.teamMorale ?? 75,
    combo: 0,
    tasksCompleted: carryOver?.tasksCompleted ?? 0,
    tasksFailed: 0,
    caughtCount: 0,
    activeTasks: [],
    player: {
      x: -5.5,
      z: 3.3,
      rotY: Math.PI,
      targetPos: null,
      walkCycle: 0,
      isMoving: false,
      isInteracting: false,
      interactingStation: null,
      sprintBoostTimer: 0,
      stealthCloakTimer: 0,
    },
    npcs,
    skills: {
      espresso: rankIdx >= 1 ? 3 : 2, // Junior+ perk: +1 free Espresso
      fakeExcel: 2,
      teamBackup: rankIdx >= 3 ? 2 : 1, // Tech Lead+ perk: +1 free Team Backup
    },
    status: 'playing',
    gameOverEnding: null,
    reviveUsed: carryOver?.reviveUsed ?? false,
    lastEventToast: null,
    nextTaskSpawnTimer: 4,
    taskCounter: 0,
    nearbyStationId: 'my_desk',
    careerXp: carryOver?.careerXp ?? 0,
    rankId,
    wallet: carryOver?.wallet ?? 0,
    raisePercent: carryOver?.raisePercent ?? 0,
    warnings,
    upgrades,
    lastEvaluation: null,
    raiseNegotiatedThisDay: false,
    startingSuspicionPenalty: 0,
    viewMode: 'roam',
    activeApp: 'mail',
    bossDistanceToDesk: 10,
    bossBehindDesk: false,
    unreadMailCount: 2,
    unreadChatCount: 1,
    nextPingTimer: 11,
    activeShiftEvent: null,
    triggeredEvents: 0,
  };

  const firstTask = spawnTask(state, 'my_desk', rng);
  if (firstTask) state.activeTasks.push(firstTask);
  const secondTask = spawnTask(state, undefined, rng);
  if (secondTask) state.activeTasks.push(secondTask);

  return state;
}

export function stepSimulation(
  prevState: OfficeSimState,
  rawDt: number,
  input: SimInput,
  rng: () => number = Math.random
): OfficeSimState {
  if (prevState.status !== 'playing') return prevState;

  const dt = Math.min(0.1, Math.max(0, rawDt));
  if (dt === 0) return prevState;

  const state: OfficeSimState = {
    ...prevState,
    player: { ...prevState.player },
    activeTasks: prevState.activeTasks.map((t) => ({ ...t })),
    npcs: prevState.npcs.map((n) => ({ ...n })),
    skills: { ...prevState.skills },
    upgrades: { ...prevState.upgrades },
  };

  const rankIdx = getRankIndex(state.rankId);
  const walkSpeedMult = 1 + state.upgrades.sneakers * 0.1;
  const workSpeedMult =
    1 + state.upgrades.keyboard * 0.12 + (rankIdx >= 2 ? 0.12 : 0); // Senior+ perk
  const stressMult = Math.max(0.5, 1 - state.upgrades.chair * 0.14);
  const energyDrainMult = Math.max(0.55, 1 - state.upgrades.cold_brew * 0.14);
  const coffeeBoostMult = 1 + state.upgrades.cold_brew * 0.15;
  const suspicionGainMult = Math.max(0.5, 1 - state.upgrades.privacy_screen * 0.15);
  const suspicionDecayMult = rankIdx >= 4 ? 1.25 : 1; // Manager+ perk

  state.shiftSeconds = Math.min(state.shiftDuration, state.shiftSeconds + dt);
  state.player.sprintBoostTimer = Math.max(0, state.player.sprintBoostTimer - dt);
  state.player.stealthCloakTimer = Math.max(0, state.player.stealthCloakTimer - dt);

  // Dynamic Mid-Shift Events (34s & 74s) to keep every shift lively
  if (state.activeShiftEvent) {
    const nextLeft = state.activeShiftEvent.timeLeft - dt;
    state.activeShiftEvent =
      nextLeft > 0 ? { ...state.activeShiftEvent, timeLeft: nextLeft } : null;
  }

  const shouldTriggerFirst = state.triggeredEvents === 0 && state.shiftSeconds >= 34;
  const shouldTriggerSecond = state.triggeredEvents === 1 && state.shiftSeconds >= 74;
  if (!state.activeShiftEvent && (shouldTriggerFirst || shouldTriggerSecond)) {
    state.triggeredEvents += 1;
    const roll = rng();
    if (roll < 0.36) {
      state.activeShiftEvent = {
        id: 'rush_hour',
        title: { vi: 'Giờ Cao Điểm (+35% KPI!)', en: 'Sprint Rush Hour (+35% KPI!)' },
        timeLeft: 18,
        duration: 18,
        tone: 'good',
      };
    } else if (roll < 0.72) {
      state.activeShiftEvent = {
        id: 'boss_patrol',
        title: { vi: 'Sếp Minh Đột Kích Hành Lang!', en: 'Boss Surprise Patrol!' },
        timeLeft: 14,
        duration: 14,
        tone: 'warn',
      };
    } else {
      state.activeShiftEvent = {
        id: 'tea_break',
        title: { vi: 'Giờ Trà Sữa Team (+Tinh thần)', en: 'Office Boba Break (+Morale)' },
        timeLeft: 14,
        duration: 14,
        tone: 'good',
      };
      state.teamMorale = clamp(state.teamMorale + 8, 0, 100);
    }
    toastSeq += 1;
    state.lastEventToast = {
      id: toastSeq,
      text: state.activeShiftEvent.title,
      tone: state.activeShiftEvent.tone,
    };
  }

  if (state.activeShiftEvent?.id === 'tea_break') {
    state.stress = clamp(state.stress - 2.6 * dt, 0, 100);
  }

  // Periodic incoming inbox/chat pings
  state.nextPingTimer -= dt;
  if (state.nextPingTimer <= 0) {
    if (rng() < 0.55) {
      state.unreadMailCount = Math.min(9, state.unreadMailCount + 1);
    } else {
      state.unreadChatCount = Math.min(9, state.unreadChatCount + 1);
    }
    state.nextPingTimer = Math.max(7, 13 - state.day * 0.5);
  }

  let isMoving = false;
  let isWorkingAtTaskOrDesk = false;
  let isSlackingAtLounge = false;

  if (state.viewMode === 'desk') {
    // Seated at your desk working on Corporate OS
    state.player.x = STATIONS.my_desk.x;
    state.player.z = STATIONS.my_desk.z;
    state.player.rotY = Math.PI;
    state.player.targetPos = null;
    state.player.isMoving = false;
    state.nearbyStationId = 'my_desk';

    if (state.activeApp === 'chill') {
      isSlackingAtLounge = true;
      state.player.isInteracting = false;
      state.player.interactingStation = null;
      state.stress = clamp(state.stress - 2.4 * dt, 0, 100);
    } else {
      isWorkingAtTaskOrDesk = true;
      state.player.isInteracting = true;
      state.player.interactingStation = 'my_desk';
      state.energy = clamp(state.energy - 0.55 * energyDrainMult * dt, 0, 100);
    }
  } else {
    // 1. Player Movement (Manual joystick/WASD overrides click-to-move)
    let moveDirX = input.moveX;
    let moveDirZ = input.moveZ;
    const manualMag = Math.hypot(moveDirX, moveDirZ);

    if (manualMag > 0.05) {
      moveDirX /= Math.max(1, manualMag);
      moveDirZ /= Math.max(1, manualMag);
      state.player.targetPos = null;
    } else if (state.player.targetPos) {
      const tdx = state.player.targetPos.x - state.player.x;
      const tdz = state.player.targetPos.z - state.player.z;
      const dist = Math.hypot(tdx, tdz);
      if (dist <= 0.22) {
        state.player.targetPos = null;
        moveDirX = 0;
        moveDirZ = 0;
      } else {
        moveDirX = tdx / dist;
        moveDirZ = tdz / dist;
      }
    } else {
      moveDirX = 0;
      moveDirZ = 0;
    }

    isMoving = Math.hypot(moveDirX, moveDirZ) > 0.05;
    state.player.isMoving = isMoving;

    if (isMoving) {
      let speed = BASE_PLAYER_SPEED * walkSpeedMult;
      if (input.sprint && state.energy > 12) {
        speed *= SPRINT_MULTIPLIER;
        state.energy = clamp(state.energy - 8 * energyDrainMult * dt, 0, 100);
      }
      if (state.player.sprintBoostTimer > 0) {
        speed *= SKILL_SPRINT_MULTIPLIER;
      }

      const moved = moveWithSlide(
        state.player.x,
        state.player.z,
        moveDirX * speed * dt,
        moveDirZ * speed * dt
      );
      state.player.x = moved.x;
      state.player.z = moved.z;
      state.player.walkCycle += dt * speed * 2.4;

      const targetRot = Math.atan2(moveDirX, moveDirZ);
      state.player.rotY += normalizeAngleDiff(targetRot, state.player.rotY) * Math.min(1, dt * 14);
    }

    // 2. Station Detection & Interaction
    const nearbyId = findNearbyStation(state.player.x, state.player.z);
    state.nearbyStationId = nearbyId;

    if (input.interact && nearbyId) {
      state.player.isInteracting = true;
      state.player.interactingStation = nearbyId;
      const station = STATIONS[nearbyId];
      const matchingTask = state.activeTasks.find((t) => t.stationId === nearbyId);

      if (matchingTask) {
        isWorkingAtTaskOrDesk = true;
        const baseRate = state.player.sprintBoostTimer > 0 ? 52 : 42;
        const workRate = baseRate * workSpeedMult;
        matchingTask.progress = Math.min(100, matchingTask.progress + workRate * dt);
        state.energy = clamp(state.energy - 3.2 * energyDrainMult * dt, 0, 100);
        state.stress = clamp(state.stress + 2.5 * stressMult * dt, 0, 100);

        if (matchingTask.progress >= 100) {
          const multiplier = 1 + state.combo * 0.15;
          const rushMult = state.activeShiftEvent?.id === 'rush_hour' ? 1.35 : 1;
          const kpiEarned = Math.round(matchingTask.kpiReward * rushMult);
          state.kpiCurrent += kpiEarned;
          state.score += Math.round(matchingTask.scoreReward * multiplier);
          state.combo += 1;
          state.tasksCompleted += 1;
          state.bossSuspicion = clamp(state.bossSuspicion - 8, 0, 100);
          state.teamMorale = clamp(state.teamMorale + 4, 0, 100);
          state.activeTasks = state.activeTasks.filter((t) => t.id !== matchingTask.id);
          toastSeq += 1;
          state.lastEventToast = {
            id: toastSeq,
            text: {
              vi: `Xong: ${matchingTask.title.vi} (+${kpiEarned} KPI)`,
              en: `Done: ${matchingTask.title.en} (+${kpiEarned} KPI)`,
            },
            tone: 'good',
          };
        }
      } else if (nearbyId === 'my_desk') {
        isWorkingAtTaskOrDesk = true;
        state.kpiCurrent += 7.5 * workSpeedMult * dt;
        state.score += Math.round(18 * dt);
        state.energy = clamp(state.energy - 2.6 * energyDrainMult * dt, 0, 100);
        state.stress = clamp(state.stress + 2.2 * stressMult * dt, 0, 100);
      } else if (nearbyId === 'coffee_bar') {
        isSlackingAtLounge = true;
        state.energy = clamp(state.energy + 28 * coffeeBoostMult * dt, 0, 100);
        state.stress = clamp(state.stress - 15 * dt, 0, 100);
      } else if (nearbyId === 'snack_fridge') {
        isSlackingAtLounge = true;
        state.stress = clamp(state.stress - 30 * dt, 0, 100);
        state.energy = clamp(state.energy + 14 * coffeeBoostMult * dt, 0, 100);
      } else if (station.isSlackingStation) {
        isSlackingAtLounge = true;
      }
    } else {
      state.player.isInteracting = false;
      state.player.interactingStation = null;
    }
  }

  // Passive gentle energy drain while moving/standing
  if (!isSlackingAtLounge) {
    state.energy = clamp(state.energy - 0.8 * energyDrainMult * dt, 0, 100);
  }

  // 3. Roaming Task Countdown & Spawning (only active while roaming the 3D office so seated desk players don't get silently penalized!)
  if (state.viewMode === 'roam') {
    const expiredTasks: ActiveTask[] = [];
    const survivingTasks: ActiveTask[] = [];
    for (const task of state.activeTasks) {
      task.timeLeft -= dt;
      if (task.timeLeft <= 0) {
        expiredTasks.push(task);
      } else {
        survivingTasks.push(task);
      }
    }
    state.activeTasks = survivingTasks;

    if (expiredTasks.length > 0) {
      state.tasksFailed += expiredTasks.length;
      state.combo = 0;
      state.stress = clamp(state.stress + 12 * stressMult * expiredTasks.length, 0, 100);
      state.teamMorale = clamp(state.teamMorale - 11 * expiredTasks.length, 0, 100);
      toastSeq += 1;
      state.lastEventToast = {
        id: toastSeq,
        text: {
          vi: `Trễ deadline: ${expiredTasks[0].title.vi}!`,
          en: `Missed deadline: ${expiredTasks[0].title.en}!`,
        },
        tone: 'warn',
      };
    }

    state.nextTaskSpawnTimer -= dt;
    const maxConcurrent = Math.min(4, 2 + Math.floor((state.day - 1) / 2));
    if (state.nextTaskSpawnTimer <= 0 || state.activeTasks.length === 0) {
      if (state.activeTasks.length < maxConcurrent) {
        const spawned = spawnTask(state, undefined, rng);
        if (spawned) state.activeTasks.push(spawned);
      }
      state.nextTaskSpawnTimer = Math.max(4.5, 8.5 - state.day * 0.4);
    }
  }

  // 4. NPC Patrol & Boss Vision Cone Detection
  let bossSpottedSlacking = false;
  let bossSawWorking = false;
  const bossPatrolMult = state.activeShiftEvent?.id === 'boss_patrol' ? 1.35 : 1;

  for (const npc of state.npcs) {
    if (npc.pauseTimer > 0) {
      npc.pauseTimer = Math.max(0, npc.pauseTimer - dt);
    } else if (npc.waypoints.length > 0) {
      const wp = npc.waypoints[npc.waypointIndex];
      const dx = wp.x - npc.x;
      const dz = wp.z - npc.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= 0.25) {
        npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
        npc.pauseTimer = npc.isBoss ? 0.55 : 0.95;
      } else {
        const effSpeed = npc.speed * (npc.isBoss ? bossPatrolMult : 1);
        const step = Math.min(dist, effSpeed * dt);
        const stepX = (dx / dist) * step;
        const stepZ = (dz / dist) * step;
        const movedNpc = moveWithSlide(npc.x, npc.z, stepX, stepZ);
        const actuallyMoved = Math.hypot(movedNpc.x - npc.x, movedNpc.z - npc.z);

        // If wall-slide gets blocked on a corner, advance cleanly to next waypoint
        if (actuallyMoved < step * 0.2) {
          npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
        } else {
          npc.x = movedNpc.x;
          npc.z = movedNpc.z;
        }
        npc.walkCycle += dt * effSpeed * 2.2;
        const targetRot = Math.atan2(dx, dz);
        npc.rotY += normalizeAngleDiff(targetRot, npc.rotY) * Math.min(1, dt * 8);
      }
    }

    if (npc.isBoss) {
      const distToDesk = Math.hypot(npc.x - STATIONS.my_desk.x, npc.z - STATIONS.my_desk.z);
      state.bossDistanceToDesk = distToDesk;
      state.bossBehindDesk = distToDesk <= 4.3;

      if (state.viewMode === 'desk') {
        if (state.bossBehindDesk && state.activeApp === 'chill' && state.player.stealthCloakTimer <= 0) {
          npc.alertState = 'spotted';
          bossSpottedSlacking = true;
        } else if (state.bossBehindDesk && (state.activeApp !== 'chill' || state.player.stealthCloakTimer > 0)) {
          npc.alertState = 'calm';
          bossSawWorking = true;
        } else {
          npc.alertState = state.bossSuspicion > 55 ? 'suspicious' : 'calm';
        }
      } else {
        const inCone = isPointInBossVision(npc, state.player.x, state.player.z);
        const isIdleStanding = !isMoving && !isWorkingAtTaskOrDesk;

        if (inCone && state.player.stealthCloakTimer <= 0 && (isSlackingAtLounge || isIdleStanding)) {
          npc.alertState = 'spotted';
          bossSpottedSlacking = true;
        } else if (inCone && (isWorkingAtTaskOrDesk || state.player.stealthCloakTimer > 0)) {
          npc.alertState = 'calm';
          bossSawWorking = true;
        } else {
          npc.alertState = state.bossSuspicion > 55 ? 'suspicious' : 'calm';
        }
      }
    }
  }

  if (bossSpottedSlacking) {
    const prevSuspicion = state.bossSuspicion;
    state.bossSuspicion = clamp(state.bossSuspicion + 42 * suspicionGainMult * dt, 0, 100);
    state.stress = clamp(state.stress + 14 * stressMult * dt, 0, 100);
    if (prevSuspicion < 45 && state.bossSuspicion >= 45) {
      state.caughtCount += 1;
      toastSeq += 1;
      state.lastEventToast = {
        id: toastSeq,
        text: {
          vi: 'Sếp Minh: "Sao giờ này còn đứng chơi ở đây?!"',
          en: 'Boss Minh: "Why are you slacking off right now?!"',
        },
        tone: 'bad',
      };
    }
  } else if (bossSawWorking) {
    state.bossSuspicion = clamp(state.bossSuspicion - 15 * suspicionDecayMult * dt, 0, 100);
  } else {
    state.bossSuspicion = clamp(state.bossSuspicion - 4.5 * suspicionDecayMult * dt, 0, 100);
  }

  // 5. Check Game Over or Shift End
  if (state.bossSuspicion >= 100) {
    state.status = 'game_over';
    state.gameOverEnding = 'boss_low';
    return state;
  }

  if (state.stress >= 100 || state.energy <= 0) {
    state.status = 'game_over';
    state.gameOverEnding = 'sanity_low';
    return state;
  }

  if (state.teamMorale <= 0) {
    state.status = 'game_over';
    state.gameOverEnding = 'team_low';
    return state;
  }

  if (state.shiftSeconds >= state.shiftDuration) {
    const evaluation = evaluateShiftEnd(state);
    state.lastEvaluation = evaluation;
    state.careerXp += evaluation.xpGained;
    state.wallet += evaluation.netPayVnd;
    state.warnings = evaluation.newWarnings;
    state.rankId = evaluation.newRankId;
    state.raiseNegotiatedThisDay = false;

    if (evaluation.fired) {
      state.status = 'game_over';
      state.gameOverEnding = 'kpi_low';
    } else {
      state.status = 'day_complete';
      state.score += Math.round(
        Math.max(0, state.kpiCurrent - state.kpiTarget) * 5 +
          state.day * 100 +
          evaluation.xpGained * 2
      );
    }
  }

  return state;
}

export function activateEspresso(state: OfficeSimState): OfficeSimState {
  if (state.status !== 'playing' || state.skills.espresso <= 0) return state;
  toastSeq += 1;
  return {
    ...state,
    energy: clamp(state.energy + 35, 0, 100),
    stress: clamp(state.stress - 10, 0, 100),
    player: {
      ...state.player,
      sprintBoostTimer: 5.5,
    },
    skills: {
      ...state.skills,
      espresso: state.skills.espresso - 1,
    },
    lastEventToast: {
      id: toastSeq,
      text: {
        vi: 'Nạp Espresso! +35 Năng lượng & Tăng tốc 5.5s!',
        en: 'Espresso Boost! +35 Energy & Speed for 5.5s!',
      },
      tone: 'good',
    },
  };
}

export function activateFakeExcel(state: OfficeSimState): OfficeSimState {
  if (state.status !== 'playing' || state.skills.fakeExcel <= 0) return state;
  toastSeq += 1;
  return {
    ...state,
    bossSuspicion: clamp(state.bossSuspicion - 45, 0, 100),
    player: {
      ...state.player,
      stealthCloakTimer: 6,
    },
    skills: {
      ...state.skills,
      fakeExcel: state.skills.fakeExcel - 1,
    },
    lastEventToast: {
      id: toastSeq,
      text: {
        vi: 'Bật Excel giả lập! Sếp tưởng bạn đang cày số liệu!',
        en: 'Fake Spreadsheet active! Boss thinks you are crunching numbers!',
      },
      tone: 'good',
    },
  };
}

export function activateTeamBackup(state: OfficeSimState): OfficeSimState {
  if (state.status !== 'playing' || state.skills.teamBackup <= 0) return state;
  toastSeq += 1;

  if (state.activeTasks.length > 0) {
    const sorted = [...state.activeTasks].sort((a, b) => a.timeLeft - b.timeLeft);
    const completed = sorted[0];
    return {
      ...state,
      kpiCurrent: state.kpiCurrent + completed.kpiReward,
      score: state.score + completed.scoreReward,
      tasksCompleted: state.tasksCompleted + 1,
      teamMorale: clamp(state.teamMorale + 10, 0, 100),
      activeTasks: state.activeTasks.filter((t) => t.id !== completed.id),
      skills: {
        ...state.skills,
        teamBackup: state.skills.teamBackup - 1,
      },
      lastEventToast: {
        id: toastSeq,
        text: {
          vi: `Cả team hỗ trợ xong ngay: ${completed.title.vi}!`,
          en: `Team Backup cleared: ${completed.title.en}!`,
        },
        tone: 'good',
      },
    };
  }

  return {
    ...state,
    kpiCurrent: state.kpiCurrent + 25,
    teamMorale: clamp(state.teamMorale + 10, 0, 100),
    skills: {
      ...state.skills,
      teamBackup: state.skills.teamBackup - 1,
    },
    lastEventToast: {
      id: toastSeq,
      text: {
        vi: 'Đồng đội buff KPI +25!',
        en: 'Team Backup +25 KPI!',
      },
      tone: 'good',
    },
  };
}

export function reviveShift(state: OfficeSimState): OfficeSimState {
  if (state.status !== 'game_over' || state.reviveUsed) return state;
  toastSeq += 1;
  const isKpiTimeout = state.gameOverEnding === 'kpi_low';

  return {
    ...state,
    status: 'playing',
    gameOverEnding: null,
    reviveUsed: true,
    warnings: isKpiTimeout ? Math.min(2, state.warnings) : state.warnings,
    energy: Math.max(65, state.energy),
    stress: Math.min(35, state.stress),
    bossSuspicion: Math.min(20, state.bossSuspicion),
    teamMorale: Math.max(55, state.teamMorale),
    shiftSeconds: isKpiTimeout
      ? Math.max(0, state.shiftDuration - 25)
      : state.shiftSeconds,
    lastEventToast: {
      id: toastSeq,
      text: {
        vi: 'Sếp cho cơ hội thứ 2! Cày nốt ca thôi!',
        en: 'Second chance granted! Finish the shift!',
      },
      tone: 'good',
    },
  };
}

export function toSaved3DProgress(state: OfficeSimState, nextDay: number): Saved3DProgress {
  return {
    mode: '3d',
    day: nextDay,
    score: state.score,
    energy: state.energy,
    stress: state.stress,
    teamMorale: state.teamMorale,
    tasksCompleted: state.tasksCompleted,
    reviveUsed: state.reviveUsed,
    careerXp: state.careerXp,
    rankId: state.rankId,
    wallet: state.wallet,
    raisePercent: state.raisePercent,
    warnings: state.warnings,
    upgrades: { ...state.upgrades },
    startingSuspicionPenalty: state.startingSuspicionPenalty,
  };
}

export interface WorkOutcomeInput {
  correct: boolean;
  kpiGain: number;
  scoreGain: number;
  stressDelta?: number;
  suspicionDelta?: number;
  teamDelta?: number;
  energyCost?: number;
  toastText: LocalizedText;
  completeStationId?: StationId;
}

export function applyWorkResult(
  prevState: OfficeSimState,
  outcome: WorkOutcomeInput
): OfficeSimState {
  if (prevState.status !== 'playing') return prevState;

  const rankIdx = getRankIndex(prevState.rankId);
  const workBonus = 1 + prevState.upgrades.keyboard * 0.12 + (rankIdx >= 2 ? 0.12 : 0);
  const stressMult = Math.max(0.5, 1 - prevState.upgrades.chair * 0.14);
  const energyMult = Math.max(0.55, 1 - prevState.upgrades.cold_brew * 0.14);
  const suspicionMult = Math.max(0.5, 1 - prevState.upgrades.privacy_screen * 0.15);

  toastSeq += 1;

  if (outcome.correct) {
    const nextCombo = prevState.combo + 1;
    const comboMult = 1 + prevState.combo * 0.15;
    const rushMult = prevState.activeShiftEvent?.id === 'rush_hour' ? 1.35 : 1;
    const kpiAdd = Math.round(outcome.kpiGain * workBonus * rushMult);
    const scoreAdd = Math.round(outcome.scoreGain * comboMult);
    const rawStress = outcome.stressDelta ?? 2.5;
    const nextStress = clamp(
      prevState.stress + (rawStress > 0 ? rawStress * stressMult : rawStress),
      0,
      100
    );
    const nextEnergy = clamp(
      prevState.energy - (outcome.energyCost ?? 3) * energyMult,
      0,
      100
    );
    const nextSuspicion = clamp(
      prevState.bossSuspicion + (outcome.suspicionDelta ?? -6),
      0,
      100
    );
    const nextTeam = clamp(prevState.teamMorale + (outcome.teamDelta ?? 3), 0, 100);

    let nextTasks = prevState.activeTasks;
    if (outcome.completeStationId) {
      nextTasks = nextTasks.filter((t) => t.stationId !== outcome.completeStationId);
    } else if (nextTasks.length > 0 && outcome.kpiGain >= 15) {
      // Solving real workstation challenges also resolves the matching desk task if present
      const deskIdx = nextTasks.findIndex((t) => t.stationId === 'my_desk');
      if (deskIdx >= 0) {
        nextTasks = nextTasks.filter((_, i) => i !== deskIdx);
      }
    }

    return {
      ...prevState,
      kpiCurrent: prevState.kpiCurrent + kpiAdd,
      score: prevState.score + scoreAdd,
      combo: nextCombo,
      tasksCompleted: prevState.tasksCompleted + 1,
      stress: nextStress,
      energy: nextEnergy,
      bossSuspicion: nextSuspicion,
      teamMorale: nextTeam,
      activeTasks: nextTasks,
      lastEventToast: {
        id: toastSeq,
        text: outcome.toastText,
        tone: 'good',
      },
    };
  }

  // Wrong answer / mistake penalty
  const suspAdd = (outcome.suspicionDelta ?? 12) * suspicionMult;
  const stressAdd = (outcome.stressDelta ?? 9) * stressMult;
  return {
    ...prevState,
    combo: 0,
    stress: clamp(prevState.stress + stressAdd, 0, 100),
    bossSuspicion: clamp(prevState.bossSuspicion + suspAdd, 0, 100),
    teamMorale: clamp(prevState.teamMorale + (outcome.teamDelta ?? -5), 0, 100),
    energy: clamp(prevState.energy - (outcome.energyCost ?? 3) * energyMult, 0, 100),
    lastEventToast: {
      id: toastSeq,
      text: outcome.toastText,
      tone: 'bad',
    },
  };
}

export function applyChillAction(prevState: OfficeSimState): OfficeSimState {
  if (prevState.status !== 'playing') return prevState;
  toastSeq += 1;
  const suspicionBump = prevState.bossDistanceToDesk <= 6.5 ? 9 : 2;
  return {
    ...prevState,
    stress: clamp(prevState.stress - 11, 0, 100),
    energy: clamp(prevState.energy + 4, 0, 100),
    bossSuspicion: clamp(prevState.bossSuspicion + suspicionBump, 0, 100),
    lastEventToast: {
      id: toastSeq,
      text: {
        vi: 'Lướt ChillFeed thư giãn (-11 Stress)',
        en: 'Scrolled ChillFeed (-11 Stress)',
      },
      tone: prevState.bossDistanceToDesk <= 6.5 ? 'warn' : 'good',
    },
  };
}

export function applyCoffeeBrewResult(
  prevState: OfficeSimState,
  quality: 'perfect' | 'good' | 'spill'
): OfficeSimState {
  if (prevState.status !== 'playing') return prevState;
  const coffeeBoostMult = 1 + prevState.upgrades.cold_brew * 0.15;
  toastSeq += 1;

  if (quality === 'perfect') {
    return {
      ...prevState,
      energy: clamp(prevState.energy + 42 * coffeeBoostMult, 0, 100),
      stress: clamp(prevState.stress - 18, 0, 100),
      score: prevState.score + 80,
      lastEventToast: {
        id: toastSeq,
        text: {
          vi: 'Cà phê pha chuẩn Barista! (+42 Năng lượng, -18 Stress)',
          en: 'Barista-Perfect Brew! (+42 Energy, -18 Stress)',
        },
        tone: 'good',
      },
    };
  }

  if (quality === 'good') {
    return {
      ...prevState,
      energy: clamp(prevState.energy + 24 * coffeeBoostMult, 0, 100),
      stress: clamp(prevState.stress - 10, 0, 100),
      lastEventToast: {
        id: toastSeq,
        text: {
          vi: 'Ly cà phê đá thơm ngon (+24 Năng lượng)',
          en: 'Solid Iced Coffee (+24 Energy)',
        },
        tone: 'good',
      },
    };
  }

  return {
    ...prevState,
    energy: clamp(prevState.energy + 8, 0, 100),
    stress: clamp(prevState.stress + 8, 0, 100),
    lastEventToast: {
      id: toastSeq,
      text: {
        vi: 'Úi! Đổ cà phê ra bàn (+8 Stress)',
        en: 'Oops! Spilled espresso on the counter (+8 Stress)',
      },
      tone: 'warn',
    },
  };
}

export function applyLoungeChillResult(
  prevState: OfficeSimState,
  quality: 'zen' | 'ok'
): OfficeSimState {
  if (prevState.status !== 'playing') return prevState;
  toastSeq += 1;

  if (quality === 'zen') {
    return {
      ...prevState,
      stress: clamp(prevState.stress - 28, 0, 100),
      energy: clamp(prevState.energy + 12, 0, 100),
      teamMorale: clamp(prevState.teamMorale + 6, 0, 100),
      score: prevState.score + 75,
      lastEventToast: {
        id: toastSeq,
        text: {
          vi: 'Trà sữa + Sofa quá đã! (-28 Stress, +6 Team)',
          en: 'Boba Lounge Zen! (-28 Stress, +6 Team)',
        },
        tone: 'good',
      },
    };
  }

  return {
    ...prevState,
    stress: clamp(prevState.stress - 15, 0, 100),
    energy: clamp(prevState.energy + 5, 0, 100),
    lastEventToast: {
      id: toastSeq,
      text: {
        vi: 'Ngồi thở nhẹ tại Sofa (-15 Stress)',
        en: 'Quick Lounge Breather (-15 Stress)',
      },
      tone: 'good',
    },
  };
}
