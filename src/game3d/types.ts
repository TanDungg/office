import { CharacterId, EndingId, LocalizedText, UpgradeId, UpgradesState } from '../engine/types';
export type { UpgradeId, UpgradesState };

export interface Vec2 {
  x: number;
  z: number;
}

export type StationId =
  | 'my_desk'
  | 'coffee_bar'
  | 'snack_fridge'
  | 'intern_desk'
  | 'printer'
  | 'meeting_room'
  | 'boss_office';

export type TaskType =
  | 'code_kpi'
  | 'fix_intern_bug'
  | 'print_report'
  | 'deliver_boss'
  | 'client_meeting';

export interface StationDef {
  id: StationId;
  label: LocalizedText;
  actionLabel: LocalizedText;
  x: number;
  z: number;
  interactRadius: number;
  color: string;
  isSlackingStation?: boolean;
}

export interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ActiveTask {
  id: string;
  type: TaskType;
  stationId: StationId;
  title: LocalizedText;
  progress: number;
  timeLeft: number;
  maxTime: number;
  kpiReward: number;
  scoreReward: number;
  urgent: boolean;
}

export interface NpcState {
  id: CharacterId;
  x: number;
  z: number;
  rotY: number;
  speed: number;
  isBoss: boolean;
  waypoints: Vec2[];
  waypointIndex: number;
  pauseTimer: number;
  visionRange: number;
  visionHalfAngle: number;
  alertState: 'calm' | 'suspicious' | 'spotted';
  walkCycle: number;
}

export interface PlayerState {
  x: number;
  z: number;
  rotY: number;
  targetPos: Vec2 | null;
  walkCycle: number;
  isMoving: boolean;
  isInteracting: boolean;
  interactingStation: StationId | null;
  sprintBoostTimer: number;
  stealthCloakTimer: number;
}

export interface SkillState {
  espresso: number;
  fakeExcel: number;
  teamBackup: number;
}

export interface EventToast {
  id: number;
  text: LocalizedText;
  tone: 'good' | 'warn' | 'bad';
}

export type PerformanceGrade = 'S' | 'A' | 'B' | 'C' | 'F';

export interface ShiftEvent {
  id: 'boss_patrol' | 'rush_hour' | 'tea_break';
  title: LocalizedText;
  timeLeft: number;
  duration: number;
  tone: 'warn' | 'good';
}

export interface ShiftEvaluation {
  grade: PerformanceGrade;
  kpiRatio: number;
  xpGained: number;
  basePayVnd: number;
  bonusPayVnd: number;
  penaltyVnd: number;
  netPayVnd: number;
  warningDelta: number;
  newWarnings: number;
  fired: boolean;
  promoted: boolean;
  previousRankId: string;
  newRankId: string;
  raiseEligible: boolean;
}

export type WorkstationApp = 'mail' | 'code' | 'excel' | 'chat' | 'chill';

export type ViewMode = 'desk' | 'roam';

export interface OfficeSimState {
  day: number;
  shiftSeconds: number;
  shiftDuration: number;
  score: number;
  kpiCurrent: number;
  kpiTarget: number;
  energy: number;
  stress: number;
  bossSuspicion: number;
  teamMorale: number;
  combo: number;
  tasksCompleted: number;
  tasksFailed: number;
  caughtCount: number;
  activeTasks: ActiveTask[];
  player: PlayerState;
  npcs: NpcState[];
  skills: SkillState;
  status: 'playing' | 'paused' | 'day_complete' | 'game_over';
  gameOverEnding: EndingId | null;
  reviveUsed: boolean;
  lastEventToast: EventToast | null;
  nextTaskSpawnTimer: number;
  taskCounter: number;
  nearbyStationId: StationId | null;
  // Career progression fields
  careerXp: number;
  rankId: string;
  wallet: number;
  raisePercent: number;
  warnings: number;
  upgrades: UpgradesState;
  lastEvaluation: ShiftEvaluation | null;
  raiseNegotiatedThisDay: boolean;
  startingSuspicionPenalty: number;
  // First-person workstation & stealth fields
  viewMode: ViewMode;
  activeApp: WorkstationApp;
  bossDistanceToDesk: number;
  bossBehindDesk: boolean;
  unreadMailCount: number;
  unreadChatCount: number;
  nextPingTimer: number;
  activeShiftEvent: ShiftEvent | null;
  triggeredEvents: number;
}

export interface ProjectedMarker {
  id: string;
  stationId?: StationId;
  actionId?: string;
  label: string;
  sublabel?: string;
  progress?: number;
  urgent?: boolean;
  kind: 'task' | 'station' | 'boss_alert' | 'life_spot' | 'actor_progress';
  x: number;
  y: number;
  visible: boolean;
}

export interface Saved3DProgress {
  mode: '3d';
  day: number;
  score: number;
  energy: number;
  stress: number;
  teamMorale: number;
  tasksCompleted: number;
  reviveUsed: boolean;
  careerXp: number;
  rankId: string;
  wallet: number;
  raisePercent: number;
  warnings: number;
  upgrades: UpgradesState;
  startingSuspicionPenalty: number;
}

export interface SimInput {
  moveX: number;
  moveZ: number;
  interact: boolean;
  sprint: boolean;
}
