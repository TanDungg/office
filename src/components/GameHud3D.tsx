import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Camera,
  CheckCircle2,
  Coffee,
  Coins,
  Droplets,
  EyeOff,
  LocateFixed,
  Monitor,
  Moon,
  Pause,
  Radio,
  Smartphone,
  Smile,
  Sparkles,
  Sun,
  TrendingUp,
  Utensils,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { formatSalary, getRankById } from '../engine/ranks';
import { Language, LocalizedText, PlayerAvatarConfig } from '../engine/types';
import { RaiseResult, RaiseStrategy, UPGRADE_DEFS } from '../game3d/careerSystem';
import { STATIONS } from '../game3d/officeLayout';
import { OfficeSimState, ProjectedMarker, StationId, WorkstationApp } from '../game3d/types';
import { getStrings } from '../i18n/uiStrings';
import { formatClock, getOutfitModeForLife, getPhaseLabel } from '../lifeSim/lifeEngine';
import { LifeState } from '../lifeSim/types';
import { LiveSessionState } from '../live/liveEngine';
import { CharacterAvatar } from './CharacterAvatar';
import { LifePhaseOverlay } from './LifePhaseOverlay';
import { MorningAlarmWidget } from './MorningAlarmWidget';
import { OfficeMiniMap } from './OfficeMiniMap';
import { PhaseTransitionBanner } from './PhaseTransitionBanner';
import { PlayerAvatar, PlayerMood } from './PlayerAvatar';
import { ProfessionWorkstation } from './ProfessionWorkstation';
import { LiveBattleHeader, LiveCommunityFooter } from './TikTokLiveOverlay';

interface GameHud3DProps {
  sim: OfficeSimState;
  life: LifeState;
  markers: ProjectedMarker[];
  language: Language;
  soundEnabled: boolean;
  avatarConfig: PlayerAvatarConfig;
  unlockedEndingsCount: number;
  autoWorkActive: boolean;
  overviewRoam: boolean;
  tutorialStep: number | null;
  promotedRankTitle?: string | null;
  liveMode?: boolean;
  compactMode?: boolean;
  isMapPanned?: boolean;
  liveSession?: LiveSessionState;
  onRecenterCamera?: () => void;
  onToggleLiveMode?: () => void;
  onPerformLifeAction: (actionId: string) => void;
  onToggleTimeScale: () => void;
  onOvertimeDecision: (stayOvertime: boolean) => void;
  onNegotiateRaise: (strategy: RaiseStrategy, result: RaiseResult) => void;
  onOpenShop: () => void;
  onJoystickMove: (x: number, z: number) => void;
  onInteractChange: (active: boolean) => void;
  onSelectStation: (stationId: StationId) => void;
  onOpenStationMiniGame: (stationId: StationId) => void;
  onSwitchViewMode: (mode: 'desk' | 'roam') => void;
  onToggleCameraPerspective: () => void;
  onSwitchApp: (app: WorkstationApp) => void;
  onPanicAltTab: () => void;
  onSolveWork: (payload: {
    correct: boolean;
    kpiGain: number;
    scoreGain: number;
    stressDelta?: number;
    suspicionDelta?: number;
    teamDelta?: number;
    toastText: LocalizedText;
  }) => void;
  onChillClick: () => void;
  onTutorialNext: () => void;
  onTutorialSkip: () => void;
  onSkillEspresso: () => void;
  onSkillFakeExcel: () => void;
  onSkillTeamBackup: () => void;
  onPause: () => void;
  onOpenPhone: () => void;
  onOpenProfile: () => void;
  onOpenCareer: () => void;
  onToggleSound: () => void;
}

function formatShiftClock(seconds: number, duration: number): string {
  const ratio = Math.min(1, Math.max(0, seconds / duration));
  const totalMinutes = Math.round(9 * 60 + ratio * 9 * 60); // 09:00 -> 18:00
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function getMoodFromSim(sim: OfficeSimState): PlayerMood {
  if (sim.bossSuspicion >= 70 || sim.stress >= 80 || sim.energy <= 20) return 'danger';
  if (sim.bossSuspicion >= 40 || sim.stress >= 55 || sim.energy <= 35) return 'stressed';
  if (sim.combo >= 2 && sim.stress < 40) return 'happy';
  return 'neutral';
}

export function GameHud3D({
  sim,
  life,
  markers,
  language,
  soundEnabled,
  avatarConfig,
  autoWorkActive,
  overviewRoam,
  tutorialStep,
  promotedRankTitle,
  liveMode = false,
  compactMode = false,
  isMapPanned = false,
  liveSession,
  onRecenterCamera,
  onToggleLiveMode,
  onPerformLifeAction,
  onToggleTimeScale,
  onOvertimeDecision,
  onNegotiateRaise,
  onOpenShop,
  onJoystickMove,
  onInteractChange,
  onSelectStation,
  onOpenStationMiniGame,
  onSwitchViewMode,
  onToggleCameraPerspective,
  onSwitchApp,
  onPanicAltTab,
  onSolveWork,
  onChillClick,
  onTutorialNext,
  onTutorialSkip,
  onSkillEspresso,
  onSkillFakeExcel,
  onSkillTeamBackup,
  onPause,
  onOpenPhone,
  onOpenProfile,
  onOpenCareer,
  onToggleSound,
}: GameHud3DProps) {
  const t = getStrings(language);
  const rank = getRankById(sim.rankId);
  const mood = getMoodFromSim(sim);
  const kpiPct = Math.min(100, Math.round((sim.kpiCurrent / sim.kpiTarget) * 100));
  const dayPct = Math.min(100, Math.max(0, Math.round(((life.dayMinutes - 390) / 1020) * 100)));
  const clockStr = formatClock(life.dayMinutes);
  const moodValue = Math.max(0, Math.min(100, Math.round(100 - sim.stress)));
  const isWorkPhase = life.phase === 'work_morning' || life.phase === 'work_afternoon';
  const outfitMode = getOutfitModeForLife(life);
  const isCompact = compactMode || liveMode;
  const isHomePhase = life.phase === 'morning_home' || life.phase === 'evening_home';
  const isNightHud = life.dayMinutes >= 1110 || life.dayMinutes < 360;
  const hudCardCls = isNightHud
    ? 'border-slate-700/80 bg-slate-900/90 text-white shadow-lg backdrop-blur-xl'
    : 'border-white/90 bg-white/92 text-slate-900 shadow-[0_8px_24px_rgba(15,23,42,0.12)] backdrop-blur-xl';
  const hasAffordableUpgrade = UPGRADE_DEFS.some((def) => {
    const lvl = sim.upgrades[def.id] ?? 0;
    return lvl < def.maxLevel && sim.wallet >= def.costs[lvl];
  });

  // Floating feedback popups ("Game Juice") when KPI / Stress / Combo jump
  const [popups, setPopups] = useState<Array<{ id: number; text: string; tone: string }>>([]);
  const prevMetricsRef = useRef({
    kpi: sim.kpiCurrent,
    combo: sim.combo,
    stress: sim.stress,
    energy: sim.energy,
  });
  const popupSeqRef = useRef(1);

  useEffect(() => {
    const prev = prevMetricsRef.current;
    const spawned: Array<{ id: number; text: string; tone: string }> = [];
    const kpiDiff = Math.round(sim.kpiCurrent - prev.kpi);
    if (kpiDiff >= 5) {
      spawned.push({
        id: popupSeqRef.current++,
        text: `+${kpiDiff} KPI`,
        tone: 'text-sky-300 border-sky-400/50 bg-sky-950/90',
      });
    }
    if (sim.combo > prev.combo && sim.combo >= 2) {
      spawned.push({
        id: popupSeqRef.current++,
        text: `COMBO x${sim.combo}!`,
        tone: 'text-amber-300 border-amber-400/50 bg-amber-950/90',
      });
    }
    const stressDrop = Math.round(prev.stress - sim.stress);
    if (stressDrop >= 10) {
      spawned.push({
        id: popupSeqRef.current++,
        text: `-${stressDrop} Stress`,
        tone: 'text-emerald-300 border-emerald-400/50 bg-emerald-950/90',
      });
    }
    prevMetricsRef.current = {
      kpi: sim.kpiCurrent,
      combo: sim.combo,
      stress: sim.stress,
      energy: sim.energy,
    };

    if (spawned.length > 0) {
      setPopups((curr) => [...curr.slice(-1), ...spawned].slice(-2));
      const ids = new Set(spawned.map((s) => s.id));
      const timer = window.setTimeout(() => {
        setPopups((curr) => curr.filter((p) => !ids.has(p.id)));
      }, 1100);
      return () => window.clearTimeout(timer);
    }
  }, [sim.kpiCurrent, sim.combo, sim.stress, sim.energy]);

  // Auto-fade transient event popup after 2.4s so stale banners never linger
  const [visibleToastId, setVisibleToastId] = useState<number | null>(null);
  useEffect(() => {
    const id = sim.lastEventToast?.id;
    if (!id) return;
    setVisibleToastId(id);
    const timer = window.setTimeout(() => {
      setVisibleToastId((curr) => (curr === id ? null : curr));
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [sim.lastEventToast?.id]);

  // Virtual Joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const joyActiveRef = useRef(false);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  const resetJoystick = () => {
    joyActiveRef.current = false;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const nearbyStation = sim.nearbyStationId ? STATIONS[sim.nearbyStationId] : null;
  const nearbyTask = sim.nearbyStationId
    ? sim.activeTasks.find((tk) => tk.stationId === sim.nearbyStationId)
    : undefined;
  const bossDangerActive =
    (sim.viewMode === 'desk' && sim.bossBehindDesk && sim.activeApp === 'chill' && sim.player.stealthCloakTimer <= 0) ||
    sim.npcs.some((n) => n.isBoss && n.alertState === 'spotted');

  const isSleepingInBed = life.phase === 'morning_home' && life.actor.pose === 'sleep';

  // Keep unused props cleanly acknowledged without rendering text clutter
  void tutorialStep;
  void onTutorialNext;
  void onTutorialSkip;
  void onInteractChange;
  void formatShiftClock;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between safe-top safe-bottom ${
        isCompact ? 'px-2' : 'p-2.5 sm:p-4'
      }`}
    >
      {/* Screen-Edge Visual Danger Vignettes */}
      {bossDangerActive ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 animate-pulse border-4 border-rose-500/80 shadow-[inset_0_0_90px_rgba(244,63,94,0.55)]"
        />
      ) : sim.stress >= 75 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 animate-pulse shadow-[inset_0_0_70px_rgba(168,85,247,0.45)]"
        />
      ) : sim.energy <= 25 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 animate-pulse shadow-[inset_0_0_70px_rgba(245,158,11,0.4)]"
        />
      ) : null}

      {/* Boss Minh Live Portrait Pop-in when approaching/spotting */}
      {bossDangerActive && (
        <div
          className={`pointer-events-none fixed z-30 flex items-center gap-2 rounded-2xl border-2 border-rose-400 bg-rose-950/95 shadow-2xl animate-bounce ${
            isCompact ? 'top-28 right-2 p-1.5' : 'top-20 right-4 p-2'
          }`}
        >
          <CharacterAvatar characterId="boss_minh" size={isCompact ? 34 : 44} variant="portrait" />
          <div className="pr-1">
            <div className="text-xs font-black text-rose-200">
              {language === 'vi' ? 'SẾP PHÁT HIỆN!' : 'SPOTTED!'}
            </div>
            <div className="text-[10px] font-bold text-white">
              {sim.viewMode === 'desk' ? '[Tab] ALT+TAB!' : '🏃‍♂️ RUN!'}
            </div>
          </div>
        </div>
      )}

      {/* Projected 3D World Floating Markers */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {markers
          .filter(
            (m) =>
              m.visible &&
              !(isSleepingInBed && m.kind === 'life_spot') &&
              (sim.viewMode === 'roam' ||
                m.kind === 'boss_alert' ||
                m.kind === 'life_spot' ||
                m.kind === 'actor_progress')
          )
          .map((m) => (
            <div
              key={m.id}
              style={{ left: `${m.x}px`, top: `${m.y}px` }}
              className="absolute -translate-x-1/2 -translate-y-full"
            >
              {m.kind === 'boss_alert' ? (
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-base font-black shadow-lg ${
                    m.urgent
                      ? 'animate-bounce border-white bg-rose-600 text-white'
                      : 'border-amber-200 bg-amber-500 text-slate-950'
                  }`}
                >
                  {m.label}
                </div>
              ) : m.kind === 'actor_progress' ? (
                <div className="min-w-[118px] rounded-2xl border-2 border-white bg-white/95 px-3 py-1.5 text-center text-slate-900 shadow-xl">
                  <div className="text-[10px] font-black text-indigo-700">
                    {m.label} {m.sublabel}
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-75"
                      style={{ width: `${Math.min(100, m.progress ?? 0)}%` }}
                    />
                  </div>
                </div>
              ) : m.kind === 'life_spot' ? (
                <button
                  type="button"
                  onClick={() => m.actionId && onPerformLifeAction(m.actionId)}
                  className="game-btn-3d pointer-events-auto relative rounded-2xl border border-stone-200 border-b-[3px] border-b-stone-300 bg-white/95 px-2.5 py-1 text-[11px] font-black text-slate-900 shadow-lg hover:scale-105 hover:border-sky-400"
                >
                  {m.label}
                  <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r border-b border-stone-300 bg-white" />
                </button>
              ) : m.kind === 'station' ? (
                <button
                  type="button"
                  onClick={() => m.stationId && onSelectStation(m.stationId)}
                  className="pointer-events-auto rounded-xl border border-stone-200 bg-white/92 px-2.5 py-1 text-center shadow-md backdrop-blur-sm transition hover:border-sky-500 hover:bg-white active:scale-95"
                >
                  <div className="text-[10px] font-extrabold text-slate-800">{m.label}</div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => m.stationId && onSelectStation(m.stationId)}
                  className={`pointer-events-auto min-w-[112px] rounded-2xl border-2 px-2.5 py-1 text-center shadow-lg transition hover:scale-105 active:scale-95 ${
                    m.urgent
                      ? 'border-rose-400 bg-rose-500 text-white'
                      : 'border-amber-300 bg-amber-400 text-slate-950'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-[10px] font-black">
                    <span>{m.label}</span>
                    {m.sublabel && (
                      <span className="rounded bg-black/20 px-1 text-[9px] font-mono">
                        {m.sublabel}
                      </span>
                    )}
                  </div>
                  {m.progress !== undefined && m.progress > 0 && (
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/20">
                      <div
                        className="h-full bg-white transition-all duration-75"
                        style={{ width: `${Math.min(100, m.progress)}%` }}
                      />
                    </div>
                  )}
                </button>
              )}
            </div>
          ))}
      </div>

      {/* TOP HUD BAR */}
      <div className={`relative z-10 flex flex-col ${isCompact ? 'gap-1' : 'gap-2'}`}>
        {isCompact ? (
          <div
            className={`pointer-events-auto flex w-full flex-col gap-1 rounded-2xl border px-2 py-1.5 backdrop-blur-lg ${
              isNightHud
                ? 'border-slate-700/80 bg-slate-900/84 text-white shadow-lg'
                : 'border-white/85 bg-white/84 text-slate-900 shadow-[0_6px_20px_rgba(15,23,42,0.1)]'
            }`}
          >
            {/* Compact Row 1: Pause + Avatar + Day/Time + Wallet + Quick Icons */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={onPause}
                  title={language === 'vi' ? 'Tạm dừng [ESC]' : 'Pause [ESC]'}
                  className={`rounded-lg p-1 transition ${
                    isNightHud
                      ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'bg-stone-100 text-slate-700 hover:bg-stone-200'
                  }`}
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="rounded-lg ring-1 ring-sky-400/60"
                >
                  <PlayerAvatar config={avatarConfig} mood={mood} outfitMode={outfitMode} size={24} />
                </button>

                <div className="flex min-w-0 items-center gap-1 text-[10px] font-black">
                  <span>N{sim.day}</span>
                  {sim.warnings > 0 && (
                    <span
                      className={`rounded px-1 text-[8.5px] font-black ${
                        sim.warnings >= 2
                          ? 'animate-pulse bg-rose-500 text-white'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {sim.warnings}/3
                    </span>
                  )}
                  <span className="opacity-40">•</span>
                  {isNightHud ? (
                    <Moon className="h-3 w-3 shrink-0 text-indigo-300" />
                  ) : (
                    <Sun className="h-3 w-3 shrink-0 text-amber-500" />
                  )}
                  <span className={`font-mono ${isNightHud ? 'text-sky-300' : 'text-sky-700'}`}>
                    {clockStr}
                  </span>
                  <button
                    type="button"
                    onClick={onToggleTimeScale}
                    className={`rounded px-1 py-0.2 text-[8.5px] font-black ${
                      life.timeScale === 2
                        ? 'bg-amber-500 text-white'
                        : isNightHud
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-stone-200 text-slate-700'
                    }`}
                  >
                    {life.timeScale}x
                  </button>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[9.5px] font-black whitespace-nowrap ${
                    isNightHud
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {formatSalary(sim.wallet, language)}
                </span>
                {!liveMode && onToggleLiveMode && (
                  <button
                    type="button"
                    onClick={onToggleLiveMode}
                    title="TikTok LIVE 9:16"
                    className={`inline-flex items-center rounded-lg p-1 text-[10px] font-black ${
                      isNightHud
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                    }`}
                  >
                    <Radio className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenPhone}
                  title={language === 'vi' ? 'Điện thoại [P]' : 'Smartphone [P]'}
                  className="relative rounded-lg bg-indigo-500 p-1 text-white shadow"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  {hasAffordableUpgrade && (
                    <span className="absolute -top-0.5 -right-0.5 h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`rounded-lg p-1 ${
                    isNightHud ? 'bg-slate-800 text-slate-200' : 'bg-stone-100 text-slate-700'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Compact Row 2: 5 Icon-Only Hairline Survival Bars */}
            <div className="grid grid-cols-5 gap-1.5">
              <div className="min-w-0">
                <div
                  className={`flex items-center justify-between text-[8.5px] font-black whitespace-nowrap ${
                    isNightHud ? 'text-sky-300' : 'text-sky-700'
                  }`}
                >
                  <span className="flex items-center gap-0.5">
                    <BarChart3 className="h-2.5 w-2.5 shrink-0" />
                    KPI
                  </span>
                  <span>
                    {Math.floor(sim.kpiCurrent)}/{sim.kpiTarget}
                  </span>
                </div>
                <div
                  className={`mt-0.5 h-1.5 overflow-hidden rounded-full ${
                    isNightHud ? 'bg-slate-800' : 'bg-sky-100'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all"
                    style={{ width: `${kpiPct}%` }}
                  />
                </div>
              </div>

              <div className="min-w-0">
                <div
                  className={`flex items-center justify-between text-[8.5px] font-black whitespace-nowrap ${
                    isNightHud ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                >
                  <Zap className="h-2.5 w-2.5 shrink-0" />
                  <span>{Math.round(sim.energy)}%</span>
                </div>
                <div
                  className={`mt-0.5 h-1.5 overflow-hidden rounded-full ${
                    isNightHud ? 'bg-slate-800' : 'bg-emerald-100'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      sim.energy <= 25
                        ? 'bg-rose-500'
                        : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                    }`}
                    style={{ width: `${Math.round(sim.energy)}%` }}
                  />
                </div>
              </div>

              <div className="min-w-0">
                <div
                  className={`flex items-center justify-between text-[8.5px] font-black whitespace-nowrap ${
                    isNightHud ? 'text-orange-300' : 'text-orange-700'
                  }`}
                >
                  <Utensils className="h-2.5 w-2.5 shrink-0" />
                  <span>{Math.round(life.hunger)}%</span>
                </div>
                <div
                  className={`mt-0.5 h-1.5 overflow-hidden rounded-full ${
                    isNightHud ? 'bg-slate-800' : 'bg-orange-100'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      life.hunger <= 20
                        ? 'bg-rose-500'
                        : 'bg-gradient-to-r from-orange-500 to-amber-400'
                    }`}
                    style={{ width: `${Math.round(life.hunger)}%` }}
                  />
                </div>
              </div>

              <div className="min-w-0">
                <div
                  className={`flex items-center justify-between text-[8.5px] font-black whitespace-nowrap ${
                    isNightHud ? 'text-cyan-300' : 'text-cyan-700'
                  }`}
                >
                  <Droplets className="h-2.5 w-2.5 shrink-0" />
                  <span>{Math.round(life.hygiene)}%</span>
                </div>
                <div
                  className={`mt-0.5 h-1.5 overflow-hidden rounded-full ${
                    isNightHud ? 'bg-slate-800' : 'bg-cyan-100'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      life.hygiene <= 30
                        ? 'bg-amber-500'
                        : 'bg-gradient-to-r from-cyan-500 to-sky-400'
                    }`}
                    style={{ width: `${Math.round(life.hygiene)}%` }}
                  />
                </div>
              </div>

              <div className="min-w-0">
                <div
                  className={`flex items-center justify-between text-[8.5px] font-black whitespace-nowrap ${
                    isNightHud ? 'text-violet-300' : 'text-violet-700'
                  }`}
                >
                  {isWorkPhase && sim.bossSuspicion >= 45 ? (
                    <AlertTriangle className="h-2.5 w-2.5 shrink-0 text-amber-500" />
                  ) : (
                    <Smile className="h-2.5 w-2.5 shrink-0" />
                  )}
                  <span>
                    {isWorkPhase && sim.bossSuspicion >= 45
                      ? `${Math.round(sim.bossSuspicion)}%`
                      : `${moodValue}%`}
                  </span>
                </div>
                <div
                  className={`mt-0.5 h-1.5 overflow-hidden rounded-full ${
                    isNightHud ? 'bg-slate-800' : 'bg-violet-100'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      isWorkPhase && sim.bossSuspicion >= 45
                        ? 'animate-pulse bg-amber-500'
                        : moodValue <= 25
                          ? 'bg-rose-500'
                          : 'bg-gradient-to-r from-violet-500 to-fuchsia-400'
                    }`}
                    style={{
                      width: `${
                        isWorkPhase && sim.bossSuspicion >= 45
                          ? Math.round(sim.bossSuspicion)
                          : moodValue
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left Desktop Header */}
          <div className={`pointer-events-auto flex items-center justify-between gap-2 rounded-2xl border px-2.5 py-1.5 ${hudCardCls}`}>
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={onPause}
                title={language === 'vi' ? 'Tạm dừng [ESC]' : 'Pause [ESC]'}
                className={`rounded-xl p-1.5 transition ${
                  isNightHud
                    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'bg-stone-100 text-slate-700 hover:bg-stone-200'
                }`}
              >
                <Pause className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onOpenProfile}
                className="rounded-xl ring-2 ring-sky-400/50 transition hover:ring-indigo-500"
              >
                <PlayerAvatar config={avatarConfig} mood={mood} outfitMode={outfitMode} size={28} />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-[11px] font-black">
                    {t.dayLabel} {sim.day}
                  </span>
                  <span
                    className={`rounded-md px-1.5 py-0.2 text-[9px] font-black ${
                      isNightHud
                        ? rank.badgeColor
                        : 'border border-indigo-200 bg-indigo-50 text-indigo-800'
                    }`}
                  >
                    {rank.title[language]}
                  </span>
                  {sim.warnings > 0 && (
                    <span
                      className={`rounded px-1 text-[9px] font-black ${
                        sim.warnings >= 2
                          ? 'animate-pulse bg-rose-500 text-white'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {sim.warnings}/3
                    </span>
                  )}
                </div>
                <div
                  className={`mt-0.5 flex items-center gap-1 text-[10px] font-extrabold ${
                    isNightHud ? 'text-sky-300' : 'text-sky-700'
                  }`}
                >
                  {isNightHud ? (
                    <Moon className="h-3 w-3 text-indigo-300" />
                  ) : (
                    <Sun className="h-3 w-3 text-amber-500" />
                  )}
                  <span className="font-mono">{clockStr}</span>
                  <button
                    type="button"
                    onClick={onToggleTimeScale}
                    title={language === 'vi' ? 'Tốc độ thời gian' : 'Time Speed'}
                    className={`rounded px-1.5 py-0.2 text-[9px] font-black transition ${
                      life.timeScale === 2
                        ? 'bg-amber-500 text-white shadow-sm'
                        : isNightHud
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-stone-200 text-slate-700 hover:bg-stone-300'
                    }`}
                  >
                    {life.timeScale}x
                  </button>
                  <span
                    className={`truncate text-[9px] font-bold ${
                      isNightHud ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    • {getPhaseLabel(life.phase, language)}
                  </span>
                  <div
                    className={`hidden h-1.5 w-10 overflow-hidden rounded-full sm:block ${
                      isNightHud ? 'bg-slate-800' : 'bg-stone-200'
                    }`}
                  >
                    <div className="h-full bg-sky-500" style={{ width: `${dayPct}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Center: 5 Real-Life Glossy Survival Capsules */}
          <div
            className={`pointer-events-auto grid grid-cols-5 flex-1 min-w-[280px] max-w-[540px] gap-2 rounded-2xl border px-3 py-2 ${hudCardCls}`}
          >
            {/* KPI */}
            <div className="min-w-0">
              <div
                className={`flex items-center justify-between gap-0.5 text-[9px] font-black whitespace-nowrap ${
                  isNightHud ? 'text-sky-300' : 'text-sky-700'
                }`}
              >
                <span className="flex items-center gap-0.5">
                  <BarChart3 className="h-2.5 w-2.5 shrink-0" />
                  KPI
                </span>
                <span>
                  {Math.floor(sim.kpiCurrent)}/{sim.kpiTarget}
                </span>
              </div>
              <div
                className={`mt-1 h-2 overflow-hidden rounded-full ${
                  isNightHud ? 'bg-slate-800' : 'bg-sky-100'
                }`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all"
                  style={{ width: `${kpiPct}%` }}
                />
              </div>
            </div>

            {/* Energy */}
            <div className="min-w-0">
              <div
                className={`flex items-center justify-between gap-0.5 text-[9px] font-black whitespace-nowrap ${
                  isNightHud ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              >
                <span className="flex items-center gap-0.5">
                  <Zap className="h-2.5 w-2.5 shrink-0" />
                  {language === 'vi' ? 'Tỉnh' : 'Eng'}
                </span>
                <span>{Math.round(sim.energy)}%</span>
              </div>
              <div
                className={`mt-1 h-2 overflow-hidden rounded-full ${
                  isNightHud ? 'bg-slate-800' : 'bg-emerald-100'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    sim.energy <= 25
                      ? 'bg-rose-500'
                      : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  }`}
                  style={{ width: `${Math.round(sim.energy)}%` }}
                />
              </div>
            </div>

            {/* Hunger */}
            <div className="min-w-0">
              <div
                className={`flex items-center justify-between gap-0.5 text-[9px] font-black whitespace-nowrap ${
                  isNightHud ? 'text-orange-300' : 'text-orange-700'
                }`}
              >
                <span className="flex items-center gap-0.5">
                  <Utensils className="h-2.5 w-2.5 shrink-0" />
                  {language === 'vi' ? 'No' : 'Food'}
                </span>
                <span>{Math.round(life.hunger)}%</span>
              </div>
              <div
                className={`mt-1 h-2 overflow-hidden rounded-full ${
                  isNightHud ? 'bg-slate-800' : 'bg-orange-100'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    life.hunger <= 20
                      ? 'bg-rose-500'
                      : 'bg-gradient-to-r from-orange-500 to-amber-400'
                  }`}
                  style={{ width: `${Math.round(life.hunger)}%` }}
                />
              </div>
            </div>

            {/* Hygiene */}
            <div className="min-w-0">
              <div
                className={`flex items-center justify-between gap-0.5 text-[9px] font-black whitespace-nowrap ${
                  isNightHud ? 'text-cyan-300' : 'text-cyan-700'
                }`}
              >
                <span className="flex items-center gap-0.5">
                  <Droplets className="h-2.5 w-2.5 shrink-0" />
                  {language === 'vi' ? 'Sạch' : 'Clean'}
                </span>
                <span>{Math.round(life.hygiene)}%</span>
              </div>
              <div
                className={`mt-1 h-2 overflow-hidden rounded-full ${
                  isNightHud ? 'bg-slate-800' : 'bg-cyan-100'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    life.hygiene <= 30
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-cyan-500 to-sky-400'
                  }`}
                  style={{ width: `${Math.round(life.hygiene)}%` }}
                />
              </div>
            </div>

            {/* Mood / Boss Suspicion */}
            <div className="min-w-0">
              <div
                className={`flex items-center justify-between gap-0.5 text-[9px] font-black whitespace-nowrap ${
                  isNightHud ? 'text-violet-300' : 'text-violet-700'
                }`}
              >
                <span className="flex items-center gap-0.5">
                  {isWorkPhase && sim.bossSuspicion >= 45 ? (
                    <AlertTriangle className="h-2.5 w-2.5 shrink-0 text-amber-500" />
                  ) : (
                    <Smile className="h-2.5 w-2.5 shrink-0" />
                  )}
                  {isWorkPhase && sim.bossSuspicion >= 45
                    ? language === 'vi'
                      ? 'Nghi'
                      : 'Susp'
                    : language === 'vi'
                      ? 'Tâm'
                      : 'Mood'}
                </span>
                <span>
                  {isWorkPhase && sim.bossSuspicion >= 45
                    ? `${Math.round(sim.bossSuspicion)}%`
                    : `${moodValue}%`}
                </span>
              </div>
              <div
                className={`mt-1 h-2 overflow-hidden rounded-full ${
                  isNightHud ? 'bg-slate-800' : 'bg-violet-100'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    isWorkPhase && sim.bossSuspicion >= 45
                      ? 'animate-pulse bg-amber-500'
                      : moodValue <= 25
                        ? 'bg-rose-500'
                        : 'bg-gradient-to-r from-violet-500 to-fuchsia-400'
                  }`}
                  style={{
                    width: `${
                      isWorkPhase && sim.bossSuspicion >= 45
                        ? Math.round(sim.bossSuspicion)
                        : moodValue
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right: Wallet + Smartphone [P] + Career & Sound */}
            <div className={`pointer-events-auto flex items-center gap-1.5 rounded-2xl border px-2.5 py-1.5 ${hudCardCls}`}>
            <div className="pr-1 text-right">
              <div
                className={`flex items-center justify-end gap-1 text-[10px] font-black ${
                  isNightHud ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              >
                <Coins className="h-3 w-3" />
                <span>{formatSalary(sim.wallet, language)}</span>
              </div>
              <div
                className={`text-xs font-black ${
                  isNightHud ? 'text-amber-300' : 'text-amber-600'
                }`}
              >
                {sim.score}
                {sim.combo > 1 && (
                  <span className="ml-1 text-[10px] text-emerald-500">x{sim.combo}</span>
                )}
              </div>
            </div>

            {onToggleLiveMode && (
              <button
                type="button"
                onClick={onToggleLiveMode}
                title="TikTok LIVE 9:16"
                className={`rounded-xl px-2 py-1.5 text-[10px] font-black transition inline-flex items-center gap-1 ${
                  liveMode
                    ? 'bg-rose-600 text-white shadow'
                    : isNightHud
                      ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/35'
                      : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100'
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">LIVE</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenPhone}
              title={language === 'vi' ? 'Điện thoại [P]' : 'Smartphone [P]'}
              className="game-btn-3d relative rounded-xl border-b-2 border-indigo-700 bg-indigo-500 p-1.5 text-white shadow hover:bg-indigo-400"
            >
              <Smartphone className="h-4 w-4" />
              {hasAffordableUpgrade && (
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 animate-pulse rounded-full border border-white bg-emerald-400" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCareer}
              title={t.career.modalTitle}
              className={`rounded-xl p-1.5 transition ${
                isNightHud
                  ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <TrendingUp className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? t.soundOn : t.soundOff}
              className={`rounded-xl p-1.5 transition ${
                isNightHud
                  ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'bg-stone-100 text-slate-700 hover:bg-stone-200'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-500" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>
            </div>
        </div>
        )}

        {/* TikTok LIVE Tug-of-War & 3-Sec Gift Legend stacked neatly right under top HUD */}
        {liveMode && liveSession && (
          <LiveBattleHeader session={liveSession} language={language} />
        )}

        {/* Live Status & Buff Chips Strip */}
        {((!isCompact && isHomePhase) ||
          life.hasCoffeeBuff ||
          life.broughtLunch ||
          life.hunger <= 25 ||
          life.hygiene <= 30 ||
          (life.lateMinutes > 0 && isWorkPhase) ||
          (life.didOvertimeToday && isWorkPhase)) && (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {!isCompact && isHomePhase && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold shadow backdrop-blur-md ${
                  outfitMode === 'home_pajamas'
                    ? 'border-sky-300 bg-sky-100/95 text-sky-900'
                    : 'border-indigo-300 bg-indigo-100/95 text-indigo-900'
                }`}
              >
                {outfitMode === 'home_pajamas'
                  ? language === 'vi'
                    ? '👕 Đồ ngủ ở nhà'
                    : '👕 Home Pajamas'
                  : language === 'vi'
                    ? '👔 Đồ công sở'
                    : '👔 Work Outfit'}
              </span>
            )}
            {life.hasCoffeeBuff && (
              <span className="rounded-full border border-amber-400/45 bg-amber-950/80 px-2 py-0.5 text-[10px] font-extrabold text-amber-200 shadow backdrop-blur-md">
                {isCompact ? '☕' : `☕ ${language === 'vi' ? 'Buff Cà Phê' : 'Coffee Buff'}`}
              </span>
            )}
            {life.broughtLunch && (
              <span className="rounded-full border border-emerald-400/45 bg-emerald-950/80 px-2 py-0.5 text-[10px] font-extrabold text-emerald-200 shadow backdrop-blur-md">
                {isCompact ? '🍱' : `🍱 ${language === 'vi' ? 'Cơm hộp' : 'Lunchbox'}`}
              </span>
            )}
            {life.hunger <= 25 && (
              <span className="animate-pulse rounded-full border border-rose-400/60 bg-rose-950/85 px-2 py-0.5 text-[10px] font-extrabold text-rose-200 shadow backdrop-blur-md">
                ⚠️ {isCompact ? (language === 'vi' ? 'Đói' : 'Hungry') : language === 'vi' ? `Đói (${Math.round(life.hunger)}%)` : `Hungry (${Math.round(life.hunger)}%)`}
              </span>
            )}
            {life.hygiene <= 30 && (
              <span className="rounded-full border border-cyan-400/50 bg-cyan-950/85 px-2 py-0.5 text-[10px] font-extrabold text-cyan-200 shadow backdrop-blur-md">
                🫧 {isCompact ? (language === 'vi' ? 'Bẩn' : 'Dirty') : language === 'vi' ? 'Cần vệ sinh' : 'Low Hygiene'}
              </span>
            )}
            {life.lateMinutes > 0 && isWorkPhase && (
              <span className="rounded-full border border-amber-400/50 bg-amber-950/85 px-2 py-0.5 text-[10px] font-extrabold text-amber-200 shadow backdrop-blur-md">
                ⏰ {language === 'vi' ? `Trễ ${Math.round(life.lateMinutes)}p` : `Late ${Math.round(life.lateMinutes)}m`}
              </span>
            )}
            {life.didOvertimeToday && isWorkPhase && (
              <span className="rounded-full border border-indigo-400/50 bg-indigo-950/85 px-2 py-0.5 text-[10px] font-extrabold text-indigo-200 shadow backdrop-blur-md">
                💼 {isCompact ? 'OT' : language === 'vi' ? 'Đang OT' : 'Overtime'}
              </span>
            )}
          </div>
        )}

        {/* Left Floating Task Panel (Desktop) OR Horizontal Scrollable Pills (Compact 9:16 Roam) */}
        {isCompact ? (
          <div className="flex flex-col items-center gap-1.5">
            {isWorkPhase && !life.overtimePromptOpen && sim.viewMode === 'roam' && sim.activeTasks.length > 0 && (
              <div className="pointer-events-auto no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto pb-0.5">
                {sim.activeTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onSelectStation(task.stationId)}
                    className={`shrink-0 rounded-xl border px-2.5 py-1 text-left shadow-sm backdrop-blur-md ${
                      task.urgent
                        ? 'border-rose-300 bg-rose-50/95 text-rose-950'
                        : 'border-white/90 bg-white/92 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold">
                      <span className="max-w-[110px] truncate">{task.title[language]}</span>
                      <span className="font-mono text-[9px] text-amber-700">
                        {Math.ceil(task.timeLeft)}s
                      </span>
                    </div>
                    <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-stone-200">
                      <div
                        className={`h-full rounded-full ${task.progress > 0 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{
                          width: `${
                            task.progress > 0
                              ? Math.min(100, task.progress)
                              : Math.max(5, (task.timeLeft / task.maxTime) * 100)
                          }%`,
                        }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Center Compact Shift Event, Auto-Fading Event Pop-in & Floating Deltas */}
            {(sim.activeShiftEvent || popups.length > 0 || (sim.lastEventToast && visibleToastId === sim.lastEventToast.id)) && (
              <div className="flex flex-col items-center gap-1 px-1">
                {sim.activeShiftEvent && (
                  <div
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black shadow-lg backdrop-blur-md animate-pulse ${
                      sim.activeShiftEvent.tone === 'warn'
                        ? 'border-rose-400/70 bg-rose-950/90 text-rose-100'
                        : 'border-amber-400/70 bg-amber-950/90 text-amber-100'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>{sim.activeShiftEvent.title[language]}</span>
                    <span className="rounded bg-black/40 px-1 text-[9px] tabular-nums">
                      {Math.ceil(sim.activeShiftEvent.timeLeft)}s
                    </span>
                  </div>
                )}

                {popups.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1">
                    {popups.map((p) => (
                      <span
                        key={p.id}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-black shadow-lg backdrop-blur-sm ${p.tone}`}
                      >
                        {p.text}
                      </span>
                    ))}
                  </div>
                )}

                {sim.lastEventToast && visibleToastId === sim.lastEventToast.id && (
                  <div
                    className={`inline-flex max-w-full items-center gap-1 rounded-full border px-3 py-0.5 text-[11px] font-extrabold shadow-xl backdrop-blur-md ${
                      sim.lastEventToast.tone === 'good'
                        ? 'border-emerald-400/50 bg-emerald-950/85 text-emerald-200'
                        : sim.lastEventToast.tone === 'warn'
                          ? 'border-amber-400/50 bg-amber-950/85 text-amber-200'
                          : 'border-rose-400/60 bg-rose-950/90 text-rose-100'
                    }`}
                  >
                    {sim.lastEventToast.tone === 'good' ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="h-3 w-3 shrink-0 text-amber-300" />
                    )}
                    <span className="truncate">{sim.lastEventToast.text[language]}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
        <div className="flex items-start justify-between gap-3">
          {isWorkPhase && !life.overtimePromptOpen && sim.viewMode === 'roam' ? (
            <div className="pointer-events-auto w-56 rounded-2xl border border-white/90 bg-white/92 p-2.5 text-slate-900 shadow-lg backdrop-blur-xl">
              <div className="mb-1 flex items-center justify-between text-[10px] font-black tracking-wide text-slate-600 uppercase">
                <span>
                  {t.hud.tasksTitle} ({sim.activeTasks.length})
                </span>
              </div>
              <div className="mb-1.5 text-[9px] font-bold text-sky-700">
                {t.hud.clickToRunHint}
              </div>
              {sim.activeTasks.length === 0 ? (
                <p className="text-[11px] font-semibold text-slate-500">{t.hud.noTasks}</p>
              ) : (
                <div className="space-y-1.5">
                  {sim.activeTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onSelectStation(task.stationId)}
                      className={`w-full rounded-xl border px-2 py-1.5 text-left transition hover:scale-[1.01] ${
                        task.urgent
                          ? 'border-rose-300 bg-rose-50 text-rose-950'
                          : 'border-stone-200 bg-stone-50 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold">
                        <span className="truncate">{task.title[language]}</span>
                        <span className="shrink-0 font-mono text-[10px] text-amber-700">
                          {Math.ceil(task.timeLeft)}s
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-200">
                        <div
                          className={`h-full rounded-full ${task.progress > 0 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                          style={{
                            width: `${
                              task.progress > 0
                                ? Math.min(100, task.progress)
                                : Math.max(5, (task.timeLeft / task.maxTime) * 100)
                            }%`,
                          }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="hidden w-56 sm:block" />
          )}

          {/* Center Compact Shift Event, Auto-Fading Event Pop-in & Floating Deltas */}
          <div className="flex flex-1 flex-col items-center gap-1.5 px-2">
            {sim.activeShiftEvent && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black shadow-lg backdrop-blur-md animate-pulse ${
                  sim.activeShiftEvent.tone === 'warn'
                    ? 'border-rose-400/70 bg-rose-950/90 text-rose-100'
                    : 'border-amber-400/70 bg-amber-950/90 text-amber-100'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>{sim.activeShiftEvent.title[language]}</span>
                <span className="rounded bg-black/40 px-1.5 py-0.2 text-[10px] tabular-nums">
                  {Math.ceil(sim.activeShiftEvent.timeLeft)}s
                </span>
              </div>
            )}

            {popups.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {popups.map((p) => (
                  <span
                    key={p.id}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black shadow-lg backdrop-blur-sm ${p.tone}`}
                  >
                    {p.text}
                  </span>
                ))}
              </div>
            )}

            {sim.lastEventToast && visibleToastId === sim.lastEventToast.id && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-extrabold shadow-xl backdrop-blur-md transition-opacity ${
                  sim.lastEventToast.tone === 'good'
                    ? 'border-emerald-400/50 bg-emerald-950/85 text-emerald-200'
                    : sim.lastEventToast.tone === 'warn'
                      ? 'border-amber-400/50 bg-amber-950/85 text-amber-200'
                      : 'border-rose-400/60 bg-rose-950/90 text-rose-100'
                }`}
              >
                {sim.lastEventToast.tone === 'good' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                )}
                <span>{sim.lastEventToast.text[language]}</span>
              </div>
            )}
          </div>

          {isWorkPhase && !life.overtimePromptOpen && sim.viewMode === 'roam' ? (
            <OfficeMiniMap sim={sim} language={language} onSelectStation={onSelectStation} />
          ) : (
            <div className="hidden w-56 sm:block" />
          )}
        </div>
        )}
      </div>

      <PhaseTransitionBanner
        phase={life.phase}
        dayMinutes={life.dayMinutes}
        language={language}
        liveMode={liveMode}
        compactMode={isCompact}
      />
      <MorningAlarmWidget
        life={life}
        language={language}
        liveMode={liveMode}
        compactMode={isCompact}
        onPerformAction={onPerformLifeAction}
      />

      {isMapPanned && onRecenterCamera && sim.viewMode !== 'desk' && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center ${
            !isWorkPhase || life.overtimePromptOpen ? 'bottom-32' : isCompact ? 'bottom-36' : 'bottom-28'
          }`}
        >
          <button
            type="button"
            onClick={onRecenterCamera}
            className="game-btn-3d pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-sky-300 border-b-2 border-b-sky-600 bg-slate-900/90 px-3 py-1.5 text-[11px] font-black text-white shadow-xl backdrop-blur-md hover:bg-slate-800"
          >
            <LocateFixed className="h-3.5 w-3.5 text-sky-400" />
            {language === 'vi' ? 'Về nhân vật' : 'Recenter'}
          </button>
        </div>
      )}

      {/* LIFE PHASE OVERLAY (Home / Street / Lunch / Evening / OT) OR OFFICE WORKSTATION / ROAM */}
      {!isWorkPhase || life.overtimePromptOpen ? (
        <LifePhaseOverlay
          sim={sim}
          life={life}
          language={language}
          liveMode={liveMode}
          compactMode={isCompact}
          liveSession={liveSession}
          promotedToTitle={promotedRankTitle}
          onPerformAction={onPerformLifeAction}
          onOvertimeDecision={onOvertimeDecision}
          onNegotiateRaise={onNegotiateRaise}
          onOpenShop={onOpenShop}
        />
      ) : sim.viewMode === 'desk' ? (
        <ProfessionWorkstation
          sim={sim}
          profession={life.profession}
          language={language}
          clockStr={clockStr}
          liveMode={liveMode}
          compactMode={isCompact}
          liveSession={liveSession}
          onSwitchApp={onSwitchApp}
          onPanicAltTab={onPanicAltTab}
          onStandUpRoam={() => onSwitchViewMode('roam')}
          onSolveWork={onSolveWork}
          onChillClick={onChillClick}
          onSkillEspresso={onSkillEspresso}
          onSkillFakeExcel={onSkillFakeExcel}
          onSkillTeamBackup={onSkillTeamBackup}
        />
      ) : isCompact ? (
        <div className="relative z-10 flex flex-col gap-1.5">
          {liveMode && liveSession && (
            <LiveCommunityFooter session={liveSession} language={language} />
          )}

          {/* Tier 1: Sit at Desk + Camera + 3 Compact Skills */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => onSwitchViewMode('desk')}
              className="game-btn-3d inline-flex items-center gap-1 rounded-xl border-b-2 border-indigo-700 bg-indigo-500 px-2.5 py-1.5 text-[11px] font-black text-white shadow hover:bg-indigo-400"
            >
              <Monitor className="h-3.5 w-3.5" />
              {language === 'vi' ? 'Ngồi bàn' : 'Desk'}
            </button>

            <button
              type="button"
              onClick={onToggleCameraPerspective}
              className="inline-flex items-center gap-1 rounded-xl border border-white/90 bg-white/90 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-800 shadow"
            >
              <Camera className="h-3.5 w-3.5 text-sky-600" />
              {overviewRoam
                ? language === 'vi'
                  ? 'Toàn cảnh'
                  : 'Overview'
                : language === 'vi'
                  ? 'Theo chân'
                  : 'Follow'}
            </button>

            <div className="flex items-center gap-1 rounded-xl border border-white/90 bg-white/92 p-1 shadow">
              <button
                type="button"
                disabled={sim.skills.espresso <= 0}
                onClick={onSkillEspresso}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-black text-amber-900 disabled:opacity-40"
              >
                <Coffee className="h-3 w-3 text-amber-600" />
                {sim.skills.espresso}
              </button>

              <button
                type="button"
                disabled={sim.skills.fakeExcel <= 0}
                onClick={onSkillFakeExcel}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-black disabled:opacity-40 ${
                  sim.player.stealthCloakTimer > 0
                    ? 'bg-sky-500 text-white'
                    : 'bg-sky-100 text-sky-900'
                }`}
              >
                <EyeOff className="h-3 w-3" />
                {sim.skills.fakeExcel}
              </button>

              <button
                type="button"
                disabled={sim.skills.teamBackup <= 0}
                onClick={onSkillTeamBackup}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-1 text-[11px] font-black text-emerald-900 disabled:opacity-40"
              >
                <Sparkles className="h-3 w-3 text-emerald-600" />
                {sim.skills.teamBackup}
              </button>
            </div>
          </div>

          {/* Tier 2: Left Thumb Joystick + Right Tactile Interact Button */}
          <div className="flex items-end justify-between gap-2">
            <div className="pointer-events-auto flex flex-col items-center">
              <div
                ref={joyBaseRef}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  joyActiveRef.current = true;
                  updateJoystick(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (!joyActiveRef.current) return;
                  updateJoystick(e.clientX, e.clientY);
                }}
                onPointerUp={resetJoystick}
                onPointerCancel={resetJoystick}
                className="relative flex h-20 w-20 touch-none items-center justify-center rounded-full border-2 border-white/90 bg-white/80 shadow-xl backdrop-blur-md"
              >
                <div
                  style={{
                    transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                  }}
                  className="h-9 w-9 rounded-full border-2 border-white bg-sky-500 shadow-md"
                />
              </div>
            </div>

            <div className="pointer-events-auto flex flex-col items-end">
              <button
                type="button"
                disabled={!nearbyStation}
                onClick={() => {
                  if (!nearbyStation) return;
                  if (nearbyStation.id === 'my_desk') {
                    onSwitchViewMode('desk');
                  } else {
                    onOpenStationMiniGame(nearbyStation.id);
                  }
                }}
                onPointerUp={() => onInteractChange(false)}
                onPointerCancel={() => onInteractChange(false)}
                className={`game-btn-3d flex h-16 w-28 touch-none flex-col items-center justify-center rounded-2xl border-b-4 px-2 text-center shadow-2xl select-none ${
                  nearbyStation
                    ? sim.player.isInteracting || autoWorkActive
                      ? 'border-emerald-700 bg-emerald-500 text-white'
                      : 'animate-pulse border-indigo-700 bg-indigo-500 text-white hover:bg-indigo-400'
                    : 'border-stone-300 bg-white/80 text-slate-400'
                }`}
              >
                <span className="text-[11px] font-black uppercase leading-tight">
                  {nearbyStation?.id === 'my_desk'
                    ? language === 'vi'
                      ? 'Mở Máy Tính'
                      : 'Open PC'
                    : nearbyTask
                      ? nearbyTask.title[language].split(' ').slice(0, 2).join(' ')
                      : nearbyStation
                        ? nearbyStation.actionLabel[language]
                        : sim.player.targetPos
                          ? t.hud.runningTo
                          : t.hud.interactFallback}
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex flex-col gap-1.5">
          {liveMode && liveSession && (
            <LiveCommunityFooter session={liveSession} language={language} />
          )}
          <div className="flex items-end justify-between gap-3">
          {/* Bottom-Left: Touch/Mouse Virtual Joystick */}
          <div className="pointer-events-auto flex flex-col items-center">
            <div
              ref={joyBaseRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                joyActiveRef.current = true;
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!joyActiveRef.current) return;
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerUp={resetJoystick}
              onPointerCancel={resetJoystick}
              className="relative flex h-24 w-24 touch-none items-center justify-center rounded-full border-2 border-white/90 bg-white/80 shadow-xl backdrop-blur-md"
            >
              <div
                style={{
                  transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                }}
                className="h-10 w-10 rounded-full border-2 border-white bg-sky-500 shadow-md"
              />
            </div>
            <span className="mt-1 hidden rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 shadow sm:block">
              {t.hud.controlsHint}
            </span>
          </div>

          {/* Bottom-Center: Back to Desk + Camera Perspective + 3 Skills */}
          <div className="pointer-events-auto flex flex-col items-center gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSwitchViewMode('desk')}
                className="game-btn-3d inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-indigo-700 bg-indigo-500 px-3.5 py-1.5 text-xs font-black text-white shadow-lg hover:bg-indigo-400"
              >
                <Monitor className="h-3.5 w-3.5" />
                {language === 'vi' ? '[F] Ngồi bàn làm việc' : '[F] Sit at Desk'}
              </button>

              <button
                type="button"
                onClick={onToggleCameraPerspective}
                className="inline-flex items-center gap-1 rounded-2xl border border-white/90 bg-white/90 px-3 py-1.5 text-[11px] font-extrabold text-slate-800 shadow hover:bg-white"
              >
                <Camera className="h-3.5 w-3.5 text-sky-600" />
                {overviewRoam
                  ? language === 'vi'
                    ? 'Toàn cảnh'
                    : 'Overview'
                  : language === 'vi'
                    ? 'Theo nhân vật'
                    : 'Follow Cam'}
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-white/90 bg-white/92 p-1.5 shadow-xl backdrop-blur-md">
              <button
                type="button"
                disabled={sim.skills.espresso <= 0}
                onClick={onSkillEspresso}
                className="game-btn-3d flex flex-col items-center rounded-xl border border-amber-300 border-b-2 border-b-amber-400 bg-amber-50 px-2.5 py-1.5 text-amber-900 hover:bg-amber-100 disabled:opacity-40"
              >
                <div className="flex items-center gap-1 text-xs font-black">
                  <Coffee className="h-3.5 w-3.5 text-amber-600" />
                  <span>{sim.skills.espresso}</span>
                </div>
                <span className="text-[9px] font-bold">[1] {t.hud.espressoSkill}</span>
              </button>

              <button
                type="button"
                disabled={sim.skills.fakeExcel <= 0}
                onClick={onSkillFakeExcel}
                className={`game-btn-3d flex flex-col items-center rounded-xl border px-2.5 py-1.5 disabled:opacity-40 ${
                  sim.player.stealthCloakTimer > 0
                    ? 'border-sky-600 bg-sky-500 text-white'
                    : 'border-sky-300 border-b-2 border-b-sky-400 bg-sky-50 text-sky-900 hover:bg-sky-100'
                }`}
              >
                <div className="flex items-center gap-1 text-xs font-black">
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>{sim.skills.fakeExcel}</span>
                </div>
                <span className="text-[9px] font-bold">[2] {t.hud.excelSkill}</span>
              </button>

              <button
                type="button"
                disabled={sim.skills.teamBackup <= 0}
                onClick={onSkillTeamBackup}
                className="game-btn-3d flex flex-col items-center rounded-xl border border-emerald-300 border-b-2 border-b-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-emerald-900 hover:bg-emerald-100 disabled:opacity-40"
              >
                <div className="flex items-center gap-1 text-xs font-black">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{sim.skills.teamBackup}</span>
                </div>
                <span className="text-[9px] font-bold">[3] {t.hud.backupSkill}</span>
              </button>
            </div>
          </div>

          {/* Bottom-Right: Interactive Mini-game or Sit at Desk Button */}
          <div className="pointer-events-auto flex flex-col items-end">
            <button
              type="button"
              disabled={!nearbyStation}
              onClick={() => {
                if (!nearbyStation) return;
                if (nearbyStation.id === 'my_desk') {
                  onSwitchViewMode('desk');
                } else {
                  onOpenStationMiniGame(nearbyStation.id);
                }
              }}
              onPointerUp={() => onInteractChange(false)}
              onPointerCancel={() => onInteractChange(false)}
              className={`game-btn-3d flex h-20 w-32 touch-none flex-col items-center justify-center rounded-3xl border-b-4 px-2.5 text-center shadow-2xl select-none ${
                nearbyStation
                  ? sim.player.isInteracting || autoWorkActive
                    ? 'border-emerald-700 bg-emerald-500 text-white'
                    : 'animate-pulse border-indigo-700 bg-indigo-500 text-white hover:bg-indigo-400'
                  : 'border-stone-300 bg-white/80 text-slate-400'
              }`}
            >
              <span className="text-xs font-black uppercase">
                {nearbyStation?.id === 'my_desk'
                  ? language === 'vi'
                    ? 'Mở Máy Tính'
                    : 'Open PC'
                  : nearbyTask
                    ? nearbyTask.title[language].split(' ').slice(0, 2).join(' ')
                    : nearbyStation
                      ? nearbyStation.actionLabel[language]
                      : sim.player.targetPos
                        ? t.hud.runningTo
                        : t.hud.interactFallback}
              </span>
              {nearbyStation && (
                <span className="mt-0.5 text-[10px] font-bold opacity-90">[E / Space]</span>
              )}
            </button>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
