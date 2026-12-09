import { LocalizedText } from '../engine/types';
import { Saved3DProgress } from '../game3d/types';

export type ProfessionId = 'engineering' | 'finance' | 'marketing';

export type DayPhase =
  | 'morning_home'
  | 'commute_street'
  | 'work_morning'
  | 'lunch_break'
  | 'work_afternoon'
  | 'evening_home';

export type SceneEnvironment = 'home' | 'street' | 'office';

export type ActorPose = 'sleep' | 'stand' | 'walk' | 'interact';

export interface LifeActorState {
  x: number;
  z: number;
  rotY: number;
  walkCycle: number;
  pose: ActorPose;
}

export interface ActiveLifeAction {
  actionId: string;
  label: LocalizedText;
  targetX: number;
  targetZ: number;
  stage: 'walking' | 'performing';
  elapsedSec: number;
  durationSec: number;
  totalGameMin: number;
  appliedGameMin: number;
  effectColor: number;
}

export interface LifeFeedback {
  id: number;
  text: LocalizedText;
  tone: 'good' | 'warn' | 'bad';
}

export interface LifeState {
  profession: ProfessionId;
  phase: DayPhase;
  dayMinutes: number; // minutes since 00:00 (390 = 06:30, 510 = 08:30, 720 = 12:00, 1050 = 17:30)
  hunger: number; // 0..100 (100 = full)
  hygiene: number; // 0..100 (100 = spotless)
  hasCoffeeBuff: boolean;
  broughtLunch: boolean;
  ateBreakfast: boolean;
  ateLunch: boolean;
  ateDinner: boolean;
  lateMinutes: number;
  morningDone: string[];
  commuteDone: string[];
  lunchDone: string[];
  eveningDone: string[];
  didOvertimeToday: boolean;
  overtimePromptOpen: boolean;
  dailyExpensesVnd: number;
  lastActionFeedback: LifeFeedback | null;
  actor: LifeActorState;
  activeAction: ActiveLifeAction | null;
  timeScale: 1 | 2;
}

export interface LifeActionDef {
  id: string;
  phase: DayPhase;
  category: 'hygiene' | 'food' | 'commute' | 'rest' | 'growth' | 'transition';
  title: LocalizedText;
  subtitle: LocalizedText;
  costVnd: number;
  durationMin: number;
  oncePerPhase: boolean;
  exclusiveGroup?: 'breakfast' | 'morning_coffee' | 'lunch' | 'dinner';
  requiresBroughtLunch?: boolean;
  effectsSummary: LocalizedText;
  icon:
    | 'alarm'
    | 'brush'
    | 'shower'
    | 'food'
    | 'coffee'
    | 'bus'
    | 'bike'
    | 'grab'
    | 'lunchbox'
    | 'nap'
    | 'boba'
    | 'work'
    | 'book'
    | 'tv'
    | 'sleep'
    | 'door';
}

export interface SavedLifeProgress extends Saved3DProgress {
  profession: ProfessionId;
  phase: DayPhase;
  dayMinutes: number;
  hunger: number;
  hygiene: number;
  broughtLunch: boolean;
  hasCoffeeBuff: boolean;
}
