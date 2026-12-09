import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CareerModal } from './components/CareerModal';
import { DayCompleteModal } from './components/DayCompleteModal';
import { EndingsModal } from './components/EndingsModal';
import { GameHud3D } from './components/GameHud3D';
import { GameOverModal } from './components/GameOverModal';
import { HelpModal } from './components/HelpModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LiveControlDock } from './components/LiveControlDock';
import { PauseModal } from './components/PauseModal';
import { PhoneDrawer } from './components/PhoneDrawer';
import { ProfileModal } from './components/ProfileModal';
import { RosterModal } from './components/RosterModal';
import { StartScreen } from './components/StartScreen';
import { StationMiniGameModal } from './components/StationMiniGameModal';
import { LiveSafeZoneGuides } from './components/TikTokLiveOverlay';
import { getRankById, RANKS } from './engine/ranks';
import {
  playCommit,
  playError,
  playFootstep,
  playGameOver,
  playNotification,
  playPowerUp,
  playPromotion,
} from './engine/sound';
import {
  loadProgress,
  mergeAccountIntoProgress,
  saveProgress,
} from './engine/storage';
import {
  AccountPayload,
  CharacterId,
  DepartmentId,
  Language,
  PersistedProgress,
  PlayerAvatarConfig,
} from './engine/types';
import { OfficeScene3D } from './game3d/OfficeScene3D';
import {
  calculateCurrentSalaryVnd,
  DEFAULT_UPGRADES,
  evaluateMilestoneEndings,
  purchaseUpgrade,
  RaiseResult,
  RaiseStrategy,
} from './game3d/careerSystem';
import { STATION_LIST, STATIONS } from './game3d/officeLayout';
import {
  activateEspresso,
  activateFakeExcel,
  activateTeamBackup,
  applyChillAction,
  applyCoffeeBrewResult,
  applyLoungeChillResult,
  applyWorkResult,
  createShiftState,
  reviveShift,
  stepSimulation,
  toSaved3DProgress,
} from './game3d/officeSimulation';
import {
  OfficeSimState,
  ProjectedMarker,
  Saved3DProgress,
  StationId,
  UpgradeId,
  WorkstationApp,
} from './game3d/types';
import {
  applyWorkPhaseTick,
  completeWorkdayToEvening,
  createInitialLifeState,
  getEnvironmentForPhase,
  mapDepartmentToProfession,
  startLifeAction,
  stepLifeRealtime,
} from './lifeSim/lifeEngine';
import { LifeState, ProfessionId, SavedLifeProgress } from './lifeSim/types';
import {
  applyLiveEventToGame,
  createInitialLiveSession,
  LIVE_GIFT_RULES,
  LiveIncomingEvent,
  LiveSessionState,
  tickLiveSession,
  TikTokLiveStatus,
} from './live/liveEngine';
import * as api from './services/api';
import { requestRewardedRevive, setServerEntitlements } from './services/monetization';

const LOCAL_3D_SAVE_KEY = 'office_survivor_3d_save_v1';
const TUTORIAL_DONE_KEY = 'office_survivor_tutorial_done_v1';

function buildSavedLifeProgress(
  sim: OfficeSimState,
  life: LifeState,
  overrideDay?: number
): SavedLifeProgress {
  const base = toSaved3DProgress(sim, overrideDay ?? sim.day);
  return {
    ...base,
    profession: life.profession,
    phase: life.phase,
    dayMinutes: life.dayMinutes,
    hunger: life.hunger,
    hygiene: life.hygiene,
    broughtLunch: life.broughtLunch,
    hasCoffeeBuff: life.hasCoffeeBuff,
  };
}

function isTutorialDone(): boolean {
  try {
    return window.localStorage.getItem(TUTORIAL_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

function markTutorialDone(): void {
  try {
    window.localStorage.setItem(TUTORIAL_DONE_KEY, '1');
  } catch {
    // Ignore
  }
}

function isSaved3D(raw: unknown): raw is SavedLifeProgress | Saved3DProgress {
  return (
    Boolean(raw) &&
    typeof raw === 'object' &&
    (raw as { mode?: string }).mode === '3d' &&
    typeof (raw as { day?: unknown }).day === 'number'
  );
}

function loadLocal3DSave(): SavedLifeProgress | Saved3DProgress | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_3D_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isSaved3D(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function saveLocal3DSave(save: SavedLifeProgress | Saved3DProgress | null): void {
  try {
    if (!save) {
      window.localStorage.removeItem(LOCAL_3D_SAVE_KEY);
    } else {
      window.localStorage.setItem(LOCAL_3D_SAVE_KEY, JSON.stringify(save));
    }
  } catch {
    // Ignore storage errors
  }
}

export function App() {
  const [progress, setProgress] = useState<PersistedProgress>(() => loadProgress());
  const [account, setAccount] = useState<AccountPayload | null>(null);
  const [resumableSave, setResumableSave] = useState<SavedLifeProgress | Saved3DProgress | null>(() =>
    loadLocal3DSave()
  );
  const [inGame, setInGame] = useState(false);

  const selectedProfession = mapDepartmentToProfession(progress.department);

  // Throttled React HUD snapshots & projected markers (refs hold 60fps sim + 24h life state)
  const simRef = useRef<OfficeSimState>(createShiftState(1));
  const [hudSim, setHudSim] = useState<OfficeSimState>(simRef.current);
  const lifeRef = useRef<LifeState>(createInitialLifeState(selectedProfession));
  const [hudLife, setHudLife] = useState<LifeState>(lifeRef.current);
  const [markers, setMarkers] = useState<ProjectedMarker[]>([]);

  const [showEndings, setShowEndings] = useState(false);
  const [showRoster, setShowRoster] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showCareer, setShowCareer] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [liveMode, setLiveMode] = useState(false);
  const [isMapPanned, setIsMapPanned] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const compactMode = liveMode || isMobileViewport;
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [autoDemoCrowd, setAutoDemoCrowd] = useState(false);
  const [liveBridgeConnected, setLiveBridgeConnected] = useState(false);
  const [tiktokStatus, setTiktokStatus] = useState<TikTokLiveStatus>({
    status: 'idle',
    username: null,
    roomId: null,
    viewerCount: 0,
    errorMessage: null,
    connectedAt: null,
  });
  const liveSessionRef = useRef<LiveSessionState>(createInitialLiveSession());
  const [hudLiveSession, setHudLiveSession] = useState<LiveSessionState>(liveSessionRef.current);
  const [careerInitialTab, setCareerInitialTab] = useState<'ladder' | 'rules' | 'shop'>('ladder');
  const [tutorialStep, setTutorialStep] = useState<number | null>(() =>
    isTutorialDone() ? null : 1
  );
  const [autoWorkActive, setAutoWorkActive] = useState(false);
  const [overviewRoam, setOverviewRoam] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeStationMiniGame, setActiveStationMiniGame] = useState<StationId | null>(null);

  const [isNewEnding, setIsNewEnding] = useState(false);
  const [promotedRankTitle, setPromotedRankTitle] = useState<string | null>(null);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<OfficeScene3D | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const joystickRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const touchInteractRef = useRef(false);
  const autoWorkRef = useRef(false);
  const autoTargetStationRef = useRef<StationId | null>(null);
  const tutorialStepRef = useRef<number | null>(tutorialStep);
  const overviewRoamRef = useRef(overviewRoam);
  const activeMiniGameRef = useRef<StationId | null>(activeStationMiniGame);
  const showPhoneRef = useRef(showPhone);
  const soundEnabledRef = useRef(progress.soundEnabled);
  const languageRef = useRef(progress.language);
  const inGameRef = useRef(inGame);
  const modalOpenRef = useRef(false);
  const seenNpcsNearbyRef = useRef<Set<string>>(new Set());
  const shiftSessionIdRef = useRef<string | null>(null);

  soundEnabledRef.current = progress.soundEnabled;
  languageRef.current = progress.language;
  inGameRef.current = inGame;
  tutorialStepRef.current = tutorialStep;
  overviewRoamRef.current = overviewRoam;
  activeMiniGameRef.current = activeStationMiniGame;
  showPhoneRef.current = showPhone;

  const anyOverlayOpen =
    showEndings ||
    showRoster ||
    showLeaderboard ||
    showProfile ||
    showAuth ||
    showCareer ||
    showHelp ||
    showPhone ||
    isPaused;
  modalOpenRef.current = anyOverlayOpen;

  const language = progress.language;
  const soundEnabled = progress.soundEnabled;

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const dispatchLiveEvent = useCallback((event: LiveIncomingEvent) => {
    const res = applyLiveEventToGame(
      simRef.current,
      lifeRef.current,
      liveSessionRef.current,
      event
    );
    simRef.current = res.sim;
    lifeRef.current = res.life;
    liveSessionRef.current = res.session;
    setHudSim(res.sim);
    setHudLife(res.life);
    setHudLiveSession(res.session);

    const soundOn = soundEnabledRef.current;
    if (event.type === 'gift') {
      if (res.isGood) {
        playPowerUp(soundOn);
      } else {
        playError(soundOn);
      }
      sceneRef.current?.spawnBurst(res.sim.player.x, res.sim.player.z, res.burstColor, 16);
    } else if (event.type === 'like' || event.type === 'follow' || event.type === 'share') {
      playNotification(soundOn);
    }
  }, []);

  // Connect to local SSE TikFinity / TikTok LIVE Bridge when liveMode is active
  useEffect(() => {
    if (!liveMode || typeof EventSource === 'undefined') {
      setLiveBridgeConnected(false);
      return;
    }

    const baseUrl = import.meta.env.VITE_API_BASE_URL ?? '';
    const streamUrl = baseUrl ? `${baseUrl}/api/live/stream` : '/api/live/stream';
    const es = new EventSource(streamUrl);

    es.addEventListener('connected', (evt) => {
      setLiveBridgeConnected(true);
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as { tiktok?: TikTokLiveStatus };
        if (parsed.tiktok) {
          setTiktokStatus(parsed.tiktok);
        }
      } catch {
        // Ignore
      }
    });

    es.addEventListener('status', (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as TikTokLiveStatus;
        if (parsed && typeof parsed.status === 'string') {
          setTiktokStatus(parsed);
        }
      } catch {
        // Ignore
      }
    });

    es.onmessage = (msg) => {
      try {
        const parsed = JSON.parse(msg.data) as LiveIncomingEvent;
        if (parsed && typeof parsed.type === 'string') {
          dispatchLiveEvent(parsed);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };

    es.onerror = () => {
      setLiveBridgeConnected(false);
    };

    return () => {
      es.close();
      setLiveBridgeConnected(false);
    };
  }, [liveMode, dispatchLiveEvent]);

  const handleConnectTikTok = useCallback(async (username: string) => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL ?? '';
    const connectUrl = baseUrl ? `${baseUrl}/api/live/connect` : '/api/live/connect';
    setTiktokStatus((curr) => ({
      ...curr,
      status: 'connecting',
      username,
      errorMessage: null,
    }));
    try {
      const res = await fetch(connectUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const body = (await res.json()) as { ok?: boolean; error?: string; tiktok?: TikTokLiveStatus };
      if (body.tiktok) {
        setTiktokStatus(body.tiktok);
      } else if (!res.ok) {
        setTiktokStatus((curr) => ({
          ...curr,
          status: 'error',
          errorMessage: body.error ?? 'Không kết nối được phòng LIVE',
        }));
      }
    } catch {
      setTiktokStatus((curr) => ({
        ...curr,
        status: 'error',
        errorMessage: 'Không kết nối được Backend! Hãy chạy npm run dev:all.',
      }));
    }
  }, []);

  const handleDisconnectTikTok = useCallback(async () => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL ?? '';
    const disconnectUrl = baseUrl ? `${baseUrl}/api/live/disconnect` : '/api/live/disconnect';
    try {
      const res = await fetch(disconnectUrl, { method: 'POST' });
      const body = (await res.json()) as { tiktok?: TikTokLiveStatus };
      if (body.tiktok) {
        setTiktokStatus(body.tiktok);
        return;
      }
    } catch {
      // Fallback reset locally
    }
    setTiktokStatus({
      status: 'idle',
      username: null,
      roomId: null,
      viewerCount: 0,
      errorMessage: null,
      connectedAt: null,
    });
  }, []);

  // Optional Auto-Demo Crowd simulator so streamers can preview LIVE energy anytime
  useEffect(() => {
    if (!liveMode || !autoDemoCrowd || !inGame) return;
    const names = ['minh_99', 'linh_cute', 'dev_khuya', 'thao_finance', 'boss_fan', 'khach_vip'];
    const giftKeys = Object.keys(LIVE_GIFT_RULES) as Array<keyof typeof LIVE_GIFT_RULES>;

    const timer = window.setInterval(() => {
      if (modalOpenRef.current || simRef.current.status !== 'playing') return;
      const user = names[Math.floor(Math.random() * names.length)];
      const roll = Math.random();
      if (roll < 0.42) {
        dispatchLiveEvent({ type: 'like', username: user, likes: 30 });
      } else if (roll < 0.56) {
        dispatchLiveEvent({ type: 'follow', username: user });
      } else if (roll < 0.7) {
        const choice = String(Math.floor(Math.random() * 3) + 1);
        dispatchLiveEvent({ type: 'chat', username: user, comment: choice });
      } else {
        const key = giftKeys[Math.floor(Math.random() * giftKeys.length)];
        const rule = LIVE_GIFT_RULES[key];
        dispatchLiveEvent({
          type: 'gift',
          username: user,
          giftName: rule.name.en,
          coins: rule.coins,
          count: 1,
        });
      }
    }, 2400);

    return () => window.clearInterval(timer);
  }, [liveMode, autoDemoCrowd, inGame, dispatchLiveEvent]);

  // Hydrate authenticated session on mount
  useEffect(() => {
    if (!api.getAuthToken()) return;
    api
      .fetchMe()
      .then((acc) => {
        setAccount(acc);
        setServerEntitlements(acc.entitlements ?? []);
        setProgress((curr) => mergeAccountIntoProgress(acc, curr));
        if (isSaved3D(acc.activeSave)) {
          setResumableSave(acc.activeSave);
          saveLocal3DSave(acc.activeSave);
        }
      })
      .catch(() => {
        // Offline resilience
      });
  }, []);

  const handleGameOverReached = useCallback((finalSim: OfficeSimState) => {
    if (!finalSim.gameOverEnding) return;
    playGameOver(soundEnabledRef.current);

    const endingId = finalSim.gameOverEnding;
    const reachedRank = getRankById(finalSim.rankId);
    const currentSalary = calculateCurrentSalaryVnd(finalSim.rankId, finalSim.raisePercent);
    saveLocal3DSave(null);
    setResumableSave(null);

    setProgress((curr) => {
      const alreadyUnlocked = curr.unlockedEndings.includes(endingId);
      setIsNewEnding(!alreadyUnlocked);
      const currentBestRankIdx = RANKS.findIndex((r) => r.id === curr.highestRankId);
      const reachedRankIdx = RANKS.findIndex((r) => r.id === reachedRank.id);
      return {
        ...curr,
        bestDays: Math.max(curr.bestDays, finalSim.day),
        highestRankId:
          reachedRankIdx > currentBestRankIdx ? reachedRank.id : curr.highestRankId,
        careerXp: Math.max(curr.careerXp ?? 0, finalSim.careerXp),
        currentSalary: Math.max(curr.currentSalary ?? 6_000_000, currentSalary),
        wallet: finalSim.wallet,
        unlockedEndings: alreadyUnlocked
          ? curr.unlockedEndings
          : [...curr.unlockedEndings, endingId],
        totalRuns: curr.totalRuns + 1,
      };
    });

    if (api.getAuthToken()) {
      const shiftSessionId = shiftSessionIdRef.current ?? undefined;
      shiftSessionIdRef.current = null;
      api
        .recordRun({
          shiftSessionId,
          daysSurvived: finalSim.day,
          rankId: reachedRank.id,
          endingId,
          decisionsCount: finalSim.tasksCompleted,
          finalStats: {
            kpi: Math.min(100, Math.round((finalSim.kpiCurrent / finalSim.kpiTarget) * 100)),
            sanity: Math.round(100 - finalSim.stress),
            boss: Math.round(100 - finalSim.bossSuspicion),
            team: Math.round(finalSim.teamMorale),
          },
          reviveUsed: finalSim.reviveUsed,
          careerXp: finalSim.careerXp,
          currentSalary,
          wallet: finalSim.wallet,
        })
        .then(({ account: updatedAcc, isNewEnding: serverNew }) => {
          setAccount(updatedAcc);
          setIsNewEnding(serverNew);
          setProgress((curr) => mergeAccountIntoProgress(updatedAcc, curr));
        })
        .catch(() => {});
    }
  }, []);

  const handleDayCompleteReached = useCallback((completedSim: OfficeSimState) => {
    playPromotion(soundEnabledRef.current);
    const evaluation = completedSim.lastEvaluation;
    const nextRank = getRankById(completedSim.rankId);
    setPromotedRankTitle(
      evaluation?.promoted ? nextRank.title[languageRef.current] : null
    );

    const checkpoint = buildSavedLifeProgress(completedSim, lifeRef.current, completedSim.day);
    saveLocal3DSave(checkpoint);
    setResumableSave(checkpoint);

    const currentSalary = calculateCurrentSalaryVnd(completedSim.rankId, completedSim.raisePercent);

    const milestoneEndings = evaluateMilestoneEndings(completedSim);

    setProgress((curr) => {
      const currentBestRankIdx = RANKS.findIndex((r) => r.id === curr.highestRankId);
      const reachedRankIdx = RANKS.findIndex((r) => r.id === nextRank.id);
      const mergedEndings = [...curr.unlockedEndings];
      for (const eid of milestoneEndings) {
        if (!mergedEndings.includes(eid)) {
          mergedEndings.push(eid);
        }
      }
      return {
        ...curr,
        bestDays: Math.max(curr.bestDays, completedSim.day),
        highestRankId:
          reachedRankIdx > currentBestRankIdx ? nextRank.id : curr.highestRankId,
        careerXp: Math.max(curr.careerXp ?? 0, completedSim.careerXp),
        currentSalary: Math.max(curr.currentSalary ?? 6_000_000, currentSalary),
        wallet: completedSim.wallet,
        upgrades: { ...completedSim.upgrades },
        unlockedEndings: mergedEndings,
      };
    });

    if (api.getAuthToken()) {
      api
        .saveActiveGame(checkpoint as unknown as never)
        .catch(() => {});
    }
  }, []);

  // Initialize Three.js 3D Scene + 60fps Game Loop
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const scene = new OfficeScene3D(host, progress.avatarConfig, (pos) => {
      if (!inGameRef.current || modalOpenRef.current) return;
      if (simRef.current.status !== 'playing') return;

      // Smart snap: tapping near any station/task selects that station directly
      let hitStation: (typeof STATION_LIST)[number] | null = null;
      let bestDist = Infinity;
      for (const st of STATION_LIST) {
        const d = Math.hypot(pos.x - st.x, pos.z - st.z);
        if (d <= st.interactRadius + 0.6 && d < bestDist) {
          bestDist = d;
          hitStation = st;
        }
      }

      if (hitStation) {
        autoWorkRef.current = false;
        setAutoWorkActive(false);
        autoTargetStationRef.current = hitStation.id;
        simRef.current = {
          ...simRef.current,
          player: { ...simRef.current.player, targetPos: { x: hitStation.x, z: hitStation.z } },
        };
        setHudSim({ ...simRef.current });
        sceneRef.current?.resetPan();
        return;
      }

      autoWorkRef.current = false;
      autoTargetStationRef.current = null;
      setAutoWorkActive(false);
      simRef.current = {
        ...simRef.current,
        player: { ...simRef.current.player, targetPos: pos },
      };
      sceneRef.current?.resetPan();
    });
    scene.setOnPanStateChange(setIsMapPanned);
    sceneRef.current = scene;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudSyncAccumulator = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const sim = simRef.current;
      const life = lifeRef.current;
      const isOfficeWorkActive =
        life.phase === 'work_morning' || life.phase === 'work_afternoon';

      if (
        inGameRef.current &&
        sim.status === 'playing' &&
        isOfficeWorkActive &&
        !life.overtimePromptOpen &&
        !modalOpenRef.current
      ) {
        const keys = keysRef.current;
        let moveX = joystickRef.current.x;
        let moveZ = joystickRef.current.z;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ += 1;

        if (Math.hypot(moveX, moveZ) > 0.1) {
          autoWorkRef.current = false;
          autoTargetStationRef.current = null;
        }

        // If player clicked a task/station and arrived in range, auto-engage work!
        if (
          autoTargetStationRef.current &&
          sim.nearbyStationId === autoTargetStationRef.current &&
          !sim.player.targetPos
        ) {
          autoWorkRef.current = true;
          autoTargetStationRef.current = null;
        } else if (autoWorkRef.current && !sim.nearbyStationId) {
          autoWorkRef.current = false;
        }

        const interact =
          touchInteractRef.current ||
          autoWorkRef.current ||
          keys.has('KeyE') ||
          keys.has('Space');
        const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');

        const prevTasksDone = sim.tasksCompleted;
        const prevUnreadTotal = sim.unreadMailCount + sim.unreadChatCount;
        const wasBehindDesk = sim.bossBehindDesk;

        const steppedSim = stepSimulation(sim, dt, { moveX, moveZ, interact, sprint });
        const phased = applyWorkPhaseTick(steppedSim, life, dt);
        let nextSim = phased.sim;
        let nextLife = phased.life;

        if (phased.transition === 'lunch') {
          setActiveStationMiniGame(null);
          playNotification(soundEnabledRef.current);
        } else if (phased.transition === 'overtime_prompt') {
          setActiveStationMiniGame(null);
          playNotification(soundEnabledRef.current);
        } else if (phased.transition === 'overtime_done') {
          setActiveStationMiniGame(null);
          const done = completeWorkdayToEvening(nextSim, nextLife, 1140);
          nextSim = done.sim;
          nextLife = done.life;
          if (nextSim.status === 'playing') {
            handleDayCompleteReached(nextSim);
          }
        }

        simRef.current = nextSim;
        lifeRef.current = nextLife;

        if (nextSim.unreadMailCount + nextSim.unreadChatCount > prevUnreadTotal) {
          playNotification(soundEnabledRef.current);
        }
        if (!wasBehindDesk && nextSim.bossBehindDesk && nextSim.viewMode === 'desk') {
          playFootstep(soundEnabledRef.current);
        }

        // Task completion particle burst + SFX
        if (nextSim.tasksCompleted > prevTasksDone) {
          playCommit(soundEnabledRef.current, 'right');
          if (sim.nearbyStationId && sim.nearbyStationId !== 'my_desk') {
            autoWorkRef.current = false;
          }
          if (sim.nearbyStationId) {
            const st = STATIONS[sim.nearbyStationId];
            scene.spawnBurst(st.x, st.z, 0x34d399, 14);
          } else {
            scene.spawnBurst(nextSim.player.x, nextSim.player.z, 0x34d399, 14);
          }
        }

        // Auto-advance Day 1 guided tutorial steps
        if (tutorialStepRef.current === 1 && nextSim.tasksCompleted >= 1) {
          setTutorialStep(2);
        } else if (
          tutorialStepRef.current === 2 &&
          (nextSim.activeApp === 'chill' || nextSim.viewMode === 'roam')
        ) {
          setTutorialStep(3);
        } else if (tutorialStepRef.current === 3 && nextSim.viewMode === 'roam') {
          setTutorialStep(4);
        }

        // Track NPC encounters when walking close to colleagues
        for (const npc of nextSim.npcs) {
          const dist = Math.hypot(npc.x - nextSim.player.x, npc.z - nextSim.player.z);
          if (dist < 2.2 && !seenNpcsNearbyRef.current.has(npc.id)) {
            seenNpcsNearbyRef.current.add(npc.id);
            const charId = npc.id as CharacterId;
            setProgress((curr) => ({
              ...curr,
              encounters: {
                ...curr.encounters,
                [charId]: (curr.encounters[charId] ?? 0) + 1,
              },
            }));
          } else if (dist > 4.2) {
            seenNpcsNearbyRef.current.delete(npc.id);
          }
        }

        // State transitions (always close open station mini-games so modals never stack)
        if (nextSim.status === 'game_over' && sim.status === 'playing') {
          setActiveStationMiniGame(null);
          setIsPaused(false);
          setHudSim(nextSim);
          setHudLife(nextLife);
          handleGameOverReached(nextSim);
        } else if (nextSim.status === 'day_complete' && sim.status === 'playing') {
          setActiveStationMiniGame(null);
          setIsPaused(false);
          setHudSim(nextSim);
          setHudLife(nextLife);
          handleDayCompleteReached(nextSim);
        }
      } else if (
        inGameRef.current &&
        sim.status === 'playing' &&
        !isOfficeWorkActive &&
        !life.overtimePromptOpen &&
        !modalOpenRef.current
      ) {
        const prevFeedbackId = life.lastActionFeedback?.id;
        const lifeTick = stepLifeRealtime(sim, life, dt);
        simRef.current = lifeTick.sim;
        lifeRef.current = lifeTick.life;

        if (lifeTick.completedActionId) {
          if (lifeTick.life.lastActionFeedback?.tone === 'bad') {
            playError(soundEnabledRef.current);
          } else {
            playPowerUp(soundEnabledRef.current);
            scene.triggerActionEffect(lifeTick.effectColor ?? 0x34d399);
          }
          if (lifeTick.dayAdvanced) {
            setPromotedRankTitle(null);
            const checkpoint = buildSavedLifeProgress(
              lifeTick.sim,
              lifeTick.life,
              lifeTick.sim.day
            );
            saveLocal3DSave(checkpoint);
            setResumableSave(checkpoint);
            setProgress((curr) => ({
              ...curr,
              bestDays: Math.max(curr.bestDays, lifeTick.sim.day),
              wallet: lifeTick.sim.wallet,
              upgrades: { ...lifeTick.sim.upgrades },
            }));
            if (api.getAuthToken()) {
              api.saveActiveGame(checkpoint as unknown as never).catch(() => {});
            }
          }
        } else if (
          lifeTick.life.lastActionFeedback &&
          lifeTick.life.lastActionFeedback.id !== prevFeedbackId &&
          lifeTick.life.lastActionFeedback.tone === 'bad'
        ) {
          playError(soundEnabledRef.current);
        }
      } else if (!inGameRef.current) {
        // Gentle idle office patrol behind the StartScreen
        const idleNpcStep = stepSimulation(
          { ...sim, shiftSeconds: 0, status: 'playing', activeTasks: [], nextTaskSpawnTimer: 99 },
          dt * 0.65,
          { moveX: 0, moveZ: 0, interact: false, sprint: false }
        );
        simRef.current = {
          ...sim,
          npcs: idleNpcStep.npcs,
        };
      }

      const activeEnv = !inGameRef.current ? 'office' : getEnvironmentForPhase(lifeRef.current.phase);
      scene.setEnvironment(activeEnv, inGameRef.current ? lifeRef.current.dayMinutes : 540);

      const nextCamMode = !inGameRef.current
        ? 'orbit_menu'
        : activeEnv === 'home'
          ? 'home_view'
          : activeEnv === 'street'
            ? 'street_view'
            : simRef.current.viewMode === 'desk'
              ? 'desk_view'
              : overviewRoamRef.current
                ? 'overview_roam'
                : 'follow_player';
      scene.setCameraMode(nextCamMode);
      const nextMarkers = scene.syncAndRender(
        simRef.current,
        dt,
        elapsed,
        languageRef.current,
        lifeRef.current
      );

      if (
        liveSessionRef.current.recentAlerts.length > 0 ||
        liveSessionRef.current.wifiOutageTimer > 0 ||
        liveSessionRef.current.vipSpotlight
      ) {
        liveSessionRef.current = tickLiveSession(liveSessionRef.current, dt);
      }

      hudSyncAccumulator += dt;
      if (inGameRef.current && hudSyncAccumulator >= 0.055) {
        hudSyncAccumulator = 0;
        setHudSim({ ...simRef.current });
        setHudLife({ ...lifeRef.current });
        setHudLiveSession(liveSessionRef.current);
        setMarkers(nextMarkers);
        setAutoWorkActive(autoWorkRef.current);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      scene.dispose();
      sceneRef.current = null;
    };
    // Intentionally mounted once; avatar updates call rebuildPlayerMesh dynamically
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleDayCompleteReached, handleGameOverReached]);

  // Rebuild 3D player character whenever avatar customization changes
  useEffect(() => {
    sceneRef.current?.rebuildPlayerMesh(progress.avatarConfig);
  }, [progress.avatarConfig]);

  // Keyboard Controls (ESC = Cancel MiniGame / Pause, Tab = Alt+Tab, F = Desk/Roam, WASD, Arrows, E, Space, 1/2/3 skills)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!inGameRef.current) return;

      if (e.code === 'Escape' && !e.repeat) {
        if (activeMiniGameRef.current !== null) {
          setActiveStationMiniGame(null);
          return;
        }
        if (showPhoneRef.current) {
          setShowPhone(false);
          return;
        }
        if (simRef.current.status === 'playing') {
          setIsPaused((prev) => !prev);
        }
        return;
      }

      if (e.code === 'KeyP' && !e.repeat && activeMiniGameRef.current === null) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (simRef.current.status === 'playing' && (!modalOpenRef.current || showPhoneRef.current)) {
          setShowPhone((prev) => !prev);
        }
        return;
      }

      if (modalOpenRef.current || activeMiniGameRef.current !== null) return;

      if (e.code === 'Tab' && simRef.current.viewMode === 'desk') {
        e.preventDefault();
        simRef.current = {
          ...simRef.current,
          activeApp: 'excel',
        };
        setHudSim(simRef.current);
        playPowerUp(soundEnabledRef.current);
        return;
      }

      if (e.code === 'KeyF' && !e.repeat) {
        const nextMode = simRef.current.viewMode === 'desk' ? 'roam' : 'desk';
        autoWorkRef.current = false;
        autoTargetStationRef.current = null;
        setAutoWorkActive(false);
        simRef.current = {
          ...simRef.current,
          viewMode: nextMode,
          player: {
            ...simRef.current.player,
            targetPos: null,
          },
        };
        setHudSim(simRef.current);
        return;
      }

      keysRef.current.add(e.code);

      if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat && simRef.current.viewMode === 'roam') {
        const nearby = simRef.current.nearbyStationId;
        if (nearby === 'my_desk') {
          simRef.current = { ...simRef.current, viewMode: 'desk' };
          setHudSim(simRef.current);
        } else if (nearby) {
          setActiveStationMiniGame(nearby);
        }
      }

      if (e.code === 'Digit1') {
        const next = activateEspresso(simRef.current);
        if (next !== simRef.current) {
          simRef.current = next;
          setHudSim(next);
          playPowerUp(soundEnabledRef.current);
          sceneRef.current?.spawnBurst(next.player.x, next.player.z, 0xf59e0b, 12);
        }
      } else if (e.code === 'Digit2') {
        const next = activateFakeExcel(simRef.current);
        if (next !== simRef.current) {
          simRef.current = next;
          setHudSim(next);
          playPowerUp(soundEnabledRef.current);
          sceneRef.current?.spawnBurst(next.player.x, next.player.z, 0x38bdf8, 12);
        }
      } else if (e.code === 'Digit3') {
        const next = activateTeamBackup(simRef.current);
        if (next !== simRef.current) {
          simRef.current = next;
          setHudSim(next);
          playPowerUp(soundEnabledRef.current);
          sceneRef.current?.spawnBurst(next.player.x, next.player.z, 0x34d399, 14);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      touchInteractRef.current = false;
      joystickRef.current = { x: 0, z: 0 };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const handleSelectStation = (stationId: StationId) => {
    const st = STATIONS[stationId];
    if (!st) return;
    autoWorkRef.current = false;
    setAutoWorkActive(false);
    autoTargetStationRef.current = stationId;
    simRef.current = {
      ...simRef.current,
      player: {
        ...simRef.current.player,
        targetPos: { x: st.x, z: st.z },
      },
    };
    setHudSim({ ...simRef.current });
    sceneRef.current?.resetPan();
  };

  const handleTutorialNext = () => {
    setTutorialStep((curr) => {
      if (curr === null) return null;
      if (curr >= 4) {
        markTutorialDone();
        return null;
      }
      return curr + 1;
    });
  };

  const handleTutorialSkip = () => {
    markTutorialDone();
    setTutorialStep(null);
  };

  const startNewShift = () => {
    const starterWallet = Math.max(progress.wallet ?? 0, 1_200_000);
    const fresh: OfficeSimState = {
      ...createShiftState(1, {
        wallet: starterWallet,
        upgrades: progress.upgrades ?? DEFAULT_UPGRADES,
      }),
      viewMode: 'roam',
    };
    const freshLife = createInitialLifeState(selectedProfession);
    simRef.current = fresh;
    lifeRef.current = freshLife;
    setHudSim(fresh);
    setHudLife(freshLife);
    autoWorkRef.current = false;
    autoTargetStationRef.current = null;
    setAutoWorkActive(false);
    setIsPaused(false);
    setShowPhone(false);
    setActiveStationMiniGame(null);
    setIsNewEnding(false);
    setPromotedRankTitle(null);
    saveLocal3DSave(null);
    setResumableSave(null);
    setInGame(true);
    playPowerUp(soundEnabled);
    if (api.getAuthToken()) {
      shiftSessionIdRef.current = null;
      api
        .startShiftSession(1)
        .then((s) => {
          shiftSessionIdRef.current = s.shiftSessionId;
        })
        .catch(() => {});
    }
  };

  const resumeSavedShift = () => {
    if (!resumableSave) return;
    const savedLife = resumableSave as Partial<SavedLifeProgress>;
    const resumed: OfficeSimState = {
      ...createShiftState(resumableSave.day, resumableSave),
      viewMode: 'roam',
    };
    const resumedLife = createInitialLifeState(
      savedLife.profession ?? selectedProfession,
      savedLife
    );
    simRef.current = resumed;
    lifeRef.current = resumedLife;
    setHudSim(resumed);
    setHudLife(resumedLife);
    setIsPaused(false);
    setShowPhone(false);
    setActiveStationMiniGame(null);
    setIsNewEnding(false);
    setPromotedRankTitle(null);
    setInGame(true);
    playPowerUp(soundEnabled);
    if (api.getAuthToken()) {
      shiftSessionIdRef.current = null;
      api
        .startShiftSession(resumed.day)
        .then((s) => {
          shiftSessionIdRef.current = s.shiftSessionId;
        })
        .catch(() => {});
    }
  };

  const handleSelectProfession = (prof: ProfessionId) => {
    setProgress((curr) => ({ ...curr, department: prof }));
    if (api.getAuthToken()) {
      api.updateProfile({ department: prof }).catch(() => {});
    }
  };

  const handleUpdateDisplayName = (name: string) => {
    const clean = name.trim().slice(0, 24) || 'Nhân viên mới';
    setProgress((curr) => ({ ...curr, displayName: clean }));
    if (api.getAuthToken()) {
      api.updateProfile({ displayName: clean }).catch(() => {});
    }
  };

  const handlePerformLifeAction = (actionId: string) => {
    sceneRef.current?.resetPan();
    const res = startLifeAction(simRef.current, lifeRef.current, actionId);
    simRef.current = res.sim;
    lifeRef.current = res.life;
    setHudSim(res.sim);
    setHudLife(res.life);

    if (res.life.lastActionFeedback?.tone === 'bad' || res.life.lastActionFeedback?.tone === 'warn') {
      playError(soundEnabled);
    }
  };

  const handleToggleTimeScale = () => {
    const nextScale: 1 | 2 = lifeRef.current.timeScale === 1 ? 2 : 1;
    const updated = { ...lifeRef.current, timeScale: nextScale };
    lifeRef.current = updated;
    setHudLife(updated);
  };

  const handleOvertimeDecision = (stayOvertime: boolean) => {
    if (stayOvertime) {
      const nextLife: LifeState = {
        ...lifeRef.current,
        didOvertimeToday: true,
        overtimePromptOpen: false,
      };
      lifeRef.current = nextLife;
      setHudLife(nextLife);
      playPowerUp(soundEnabled);
      return;
    }

    const done = completeWorkdayToEvening(simRef.current, lifeRef.current, 1080);
    simRef.current = done.sim;
    lifeRef.current = done.life;
    setHudSim(done.sim);
    setHudLife(done.life);

    if (done.sim.status === 'game_over') {
      handleGameOverReached(done.sim);
    } else {
      handleDayCompleteReached(done.sim);
      const checkpoint = buildSavedLifeProgress(done.sim, done.life, done.sim.day);
      saveLocal3DSave(checkpoint);
      setResumableSave(checkpoint);
      if (api.getAuthToken()) {
        api.saveActiveGame(checkpoint as unknown as never).catch(() => {});
      }
    }
  };

  const startNextDay = () => {
    const curr = simRef.current;
    const nextDayState: OfficeSimState = {
      ...createShiftState(curr.day + 1, {
        score: curr.score,
        energy: curr.energy,
        stress: curr.stress,
        teamMorale: curr.teamMorale,
        tasksCompleted: curr.tasksCompleted,
        reviveUsed: curr.reviveUsed,
        careerXp: curr.careerXp,
        rankId: curr.rankId,
        wallet: curr.wallet,
        raisePercent: curr.raisePercent,
        warnings: curr.warnings,
        upgrades: curr.upgrades,
        startingSuspicionPenalty: curr.startingSuspicionPenalty,
      }),
      viewMode: 'roam',
    };
    simRef.current = nextDayState;
    setHudSim(nextDayState);
    setPromotedRankTitle(null);
    playPowerUp(soundEnabled);
    if (api.getAuthToken() && !shiftSessionIdRef.current) {
      api
        .startShiftSession(nextDayState.day)
        .then((s) => {
          shiftSessionIdRef.current = s.shiftSessionId;
        })
        .catch(() => {});
    }
  };

  const handleSwitchApp = (app: WorkstationApp) => {
    simRef.current = {
      ...simRef.current,
      activeApp: app,
      unreadMailCount: app === 'mail' ? 0 : simRef.current.unreadMailCount,
      unreadChatCount: app === 'chat' ? 0 : simRef.current.unreadChatCount,
    };
    setHudSim(simRef.current);
  };

  const handlePanicAltTab = () => {
    simRef.current = {
      ...simRef.current,
      activeApp: 'excel',
    };
    setHudSim(simRef.current);
    playPowerUp(soundEnabled);
  };

  const handleSwitchViewMode = (mode: 'desk' | 'roam') => {
    autoWorkRef.current = false;
    autoTargetStationRef.current = null;
    setAutoWorkActive(false);
    simRef.current = {
      ...simRef.current,
      viewMode: mode,
      player: {
        ...simRef.current.player,
        targetPos: null,
      },
    };
    setHudSim(simRef.current);
  };

  const handleSolveWork = (payload: {
    correct: boolean;
    kpiGain: number;
    scoreGain: number;
    stressDelta?: number;
    suspicionDelta?: number;
    teamDelta?: number;
    toastText: { vi: string; en: string };
    stationId?: StationId;
  }) => {
    const next = applyWorkResult(simRef.current, {
      correct: payload.correct,
      kpiGain: payload.kpiGain,
      scoreGain: payload.scoreGain,
      stressDelta: payload.stressDelta,
      suspicionDelta: payload.suspicionDelta,
      teamDelta: payload.teamDelta,
      toastText: payload.toastText,
      completeStationId: payload.stationId,
    });
    simRef.current = next;
    setHudSim(next);
    if (payload.correct) {
      playCommit(soundEnabled, 'right');
      sceneRef.current?.spawnBurst(next.player.x, next.player.z, 0x34d399, 12);
    } else {
      playError(soundEnabled);
    }
  };

  const handleChillClick = () => {
    const next = applyChillAction(simRef.current);
    simRef.current = next;
    setHudSim(next);
    playCommit(soundEnabled, 'left');
  };

  const handleNegotiateRaise = (_strategy: RaiseStrategy, result: RaiseResult) => {
    const curr = simRef.current;
    const updated: OfficeSimState = {
      ...curr,
      raisePercent: curr.raisePercent + result.raiseAdded,
      energy: result.energyBonus > 0 ? 100 : curr.energy,
      stress: result.stressRelief > 0 ? 5 : curr.stress,
      startingSuspicionPenalty: curr.startingSuspicionPenalty + result.suspicionPenalty,
      raiseNegotiatedThisDay: true,
    };
    simRef.current = updated;
    setHudSim(updated);

    const checkpoint = toSaved3DProgress(updated, updated.day + 1);
    saveLocal3DSave(checkpoint);
    setResumableSave(checkpoint);

    const newSalary = calculateCurrentSalaryVnd(updated.rankId, updated.raisePercent);
    setProgress((p) => ({
      ...p,
      currentSalary: Math.max(p.currentSalary ?? 6_000_000, newSalary),
    }));

    if (api.getAuthToken()) {
      api.saveActiveGame(checkpoint as unknown as never).catch(() => {});
    }
    playPowerUp(soundEnabled);
  };

  const handleBuyUpgrade = (id: UpgradeId) => {
    const activeTarget = inGame ? simRef.current : null;
    const baseWallet = activeTarget ? activeTarget.wallet : resumableSave?.wallet ?? progress.wallet ?? 0;
    const baseUpgrades = activeTarget
      ? activeTarget.upgrades
      : resumableSave?.upgrades ?? DEFAULT_UPGRADES;

    const result = purchaseUpgrade(baseWallet, baseUpgrades, id);
    if (!result.ok) return;

    playPowerUp(soundEnabled);

    if (activeTarget) {
      const updated = {
        ...activeTarget,
        wallet: result.wallet,
        upgrades: result.upgrades,
      };
      simRef.current = updated;
      setHudSim(updated);

      if (updated.status === 'day_complete') {
        const checkpoint = toSaved3DProgress(updated, updated.day + 1);
        saveLocal3DSave(checkpoint);
        setResumableSave(checkpoint);
        if (api.getAuthToken()) {
          api.saveActiveGame(checkpoint as unknown as never).catch(() => {});
        }
      }
    } else if (resumableSave) {
      const updatedSave: Saved3DProgress = {
        ...resumableSave,
        wallet: result.wallet,
        upgrades: result.upgrades,
      };
      saveLocal3DSave(updatedSave);
      setResumableSave(updatedSave);
      if (api.getAuthToken()) {
        api.saveActiveGame(updatedSave as unknown as never).catch(() => {});
      }
    }

    setProgress((p) => ({
      ...p,
      wallet: result.wallet,
      upgrades: result.upgrades,
    }));
  };

  const handleRevive = async () => {
    const res = await requestRewardedRevive();
    if (!res.rewarded) return;
    const wasKpiFail = simRef.current.gameOverEnding === 'kpi_low';
    const revived = reviveShift(simRef.current);
    simRef.current = revived;
    setHudSim(revived);
    if (wasKpiFail || lifeRef.current.phase === 'evening_home') {
      const revivedLife: LifeState = {
        ...lifeRef.current,
        phase: 'work_afternoon',
        dayMinutes: 975, // 16:15 -> ~20s left to finish KPI
        overtimePromptOpen: false,
      };
      lifeRef.current = revivedLife;
      setHudLife(revivedLife);
    }
    playPowerUp(soundEnabled);
    sceneRef.current?.spawnBurst(revived.player.x, revived.player.z, 0xfbbf24, 16);
  };

  const toggleLanguage = (nextLang: Language) => {
    setProgress((curr) => ({ ...curr, language: nextLang }));
    if (api.getAuthToken()) {
      api.updateProfile({ language: nextLang }).catch(() => {});
    }
  };

  const toggleSound = () => {
    const nextSound = !progress.soundEnabled;
    setProgress((curr) => ({ ...curr, soundEnabled: nextSound }));
    if (api.getAuthToken()) {
      api.updateProfile({ soundEnabled: nextSound }).catch(() => {});
    }
  };

  const handleAuthSuccess = (acc: AccountPayload) => {
    setAccount(acc);
    setServerEntitlements(acc.entitlements ?? []);
    setProgress((curr) => mergeAccountIntoProgress(acc, curr));
    if (isSaved3D(acc.activeSave)) {
      setResumableSave(acc.activeSave);
      saveLocal3DSave(acc.activeSave);
    } else {
      setResumableSave(null);
      saveLocal3DSave(null);
      const fresh = createShiftState(1);
      simRef.current = fresh;
      setHudSim(fresh);
    }
    setShowAuth(false);
  };

  const handleLogout = () => {
    void api.logout();
    shiftSessionIdRef.current = null;
    setServerEntitlements([]);
    setAccount(null);
  };

  const handleLogoutAll = async () => {
    await api.logoutAll();
    shiftSessionIdRef.current = null;
    setServerEntitlements([]);
    setAccount(null);
    setShowProfile(false);
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string) => {
    await api.changePassword(currentPassword, newPassword);
  };

  const handleDeleteAccount = async (password: string) => {
    await api.deleteAccount(password);
    shiftSessionIdRef.current = null;
    setServerEntitlements([]);
    saveLocal3DSave(null);
    setResumableSave(null);
    setAccount(null);
    setInGame(false);
    setShowProfile(false);
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    department: DepartmentId;
    avatarConfig: PlayerAvatarConfig;
  }) => {
    setProgress((curr) => ({
      ...curr,
      displayName: updates.displayName,
      department: updates.department,
      avatarConfig: updates.avatarConfig,
    }));

    if (api.getAuthToken()) {
      try {
        const updated = await api.updateProfile(updates);
        setAccount((curr) => (curr ? { ...curr, profile: updated } : curr));
      } catch {
        // Offline fallback
      }
    }
  };

  return (
    <div
      className={
        liveMode
          ? 'flex min-h-dvh w-full flex-col items-center justify-center gap-3 overflow-x-hidden overflow-y-auto bg-zinc-950 p-0 sm:flex-row sm:gap-4 sm:p-4'
          : 'relative h-dvh w-full overflow-hidden bg-slate-950'
      }
    >
      {/* Game Viewport Stage (Full-screen normally OR Crisp 9:16 Vertical Capture Box in LIVE mode) */}
      <div
        className={
          liveMode
            ? 'live-stage-container relative h-dvh w-full shrink-0 overflow-hidden bg-slate-950 sm:aspect-[9/16] sm:h-[min(94dvh,880px)] sm:w-auto sm:max-w-full sm:rounded-[28px] sm:border-2 sm:border-zinc-700 sm:shadow-[0_24px_80px_rgba(0,0,0,0.85)]'
            : 'relative h-full w-full overflow-hidden bg-slate-950'
        }
      >
        {/* Persistent 3D Three.js Canvas inside Stage */}
        <div ref={canvasHostRef} className="absolute inset-0 z-0" />

        {liveMode && (
          <LiveSafeZoneGuides showSafeZones={showSafeZones} language={language} />
        )}

        {!inGame ? (
          <StartScreen
            progress={progress}
            account={account}
            resumableSave={resumableSave}
            selectedProfession={selectedProfession}
            liveMode={liveMode}
            compactMode={compactMode}
            onToggleLiveMode={() => setLiveMode((v) => !v)}
            onSelectProfession={handleSelectProfession}
            onUpdateDisplayName={handleUpdateDisplayName}
            onStartNew={startNewShift}
            onResume={resumeSavedShift}
            onOpenEndings={() => setShowEndings(true)}
            onOpenRoster={() => setShowRoster(true)}
            onOpenLeaderboard={() => setShowLeaderboard(true)}
            onOpenCareer={() => {
              setCareerInitialTab('ladder');
              setShowCareer(true);
            }}
            onOpenHelp={() => setShowHelp(true)}
            onOpenProfile={() => setShowProfile(true)}
            onOpenAuth={() => setShowAuth(true)}
            onToggleLanguage={toggleLanguage}
            onToggleSound={toggleSound}
          />
        ) : (
          <GameHud3D
            sim={hudSim}
            life={hudLife}
            markers={markers}
            language={language}
            soundEnabled={soundEnabled}
            avatarConfig={progress.avatarConfig}
            unlockedEndingsCount={progress.unlockedEndings.length}
            autoWorkActive={autoWorkActive}
            overviewRoam={overviewRoam}
            tutorialStep={tutorialStep}
            promotedRankTitle={promotedRankTitle}
            liveMode={liveMode}
            compactMode={compactMode}
            isMapPanned={isMapPanned}
            liveSession={hudLiveSession}
            onRecenterCamera={() => sceneRef.current?.resetPan()}
            onToggleLiveMode={() => setLiveMode((v) => !v)}
            onPerformLifeAction={handlePerformLifeAction}
          onToggleTimeScale={handleToggleTimeScale}
          onOvertimeDecision={handleOvertimeDecision}
          onNegotiateRaise={handleNegotiateRaise}
          onOpenShop={() => {
            setCareerInitialTab('shop');
            setShowCareer(true);
          }}
          onJoystickMove={(x, z) => {
            joystickRef.current = { x, z };
            if (Math.hypot(x, z) > 0.15) {
              sceneRef.current?.resetPan();
            }
          }}
          onInteractChange={(active) => {
            touchInteractRef.current = active;
          }}
          onSelectStation={handleSelectStation}
          onOpenStationMiniGame={(stId) => setActiveStationMiniGame(stId)}
          onSwitchViewMode={handleSwitchViewMode}
          onToggleCameraPerspective={() => setOverviewRoam((v) => !v)}
          onSwitchApp={handleSwitchApp}
          onPanicAltTab={handlePanicAltTab}
          onSolveWork={handleSolveWork}
          onChillClick={handleChillClick}
          onTutorialNext={handleTutorialNext}
          onTutorialSkip={handleTutorialSkip}
          onSkillEspresso={() => {
            const next = activateEspresso(simRef.current);
            if (next !== simRef.current) {
              simRef.current = next;
              setHudSim(next);
              playPowerUp(soundEnabled);
              sceneRef.current?.spawnBurst(next.player.x, next.player.z, 0xf59e0b, 12);
            }
          }}
          onSkillFakeExcel={() => {
            const next = activateFakeExcel(simRef.current);
            if (next !== simRef.current) {
              simRef.current = next;
              setHudSim(next);
              playPowerUp(soundEnabled);
              sceneRef.current?.spawnBurst(next.player.x, next.player.z, 0x38bdf8, 12);
            }
          }}
          onSkillTeamBackup={() => {
            const next = activateTeamBackup(simRef.current);
            if (next !== simRef.current) {
              simRef.current = next;
              setHudSim(next);
              playPowerUp(soundEnabled);
              sceneRef.current?.spawnBurst(next.player.x, next.player.z, 0x34d399, 14);
            }
          }}
          onPause={() => setIsPaused(true)}
          onOpenPhone={() => setShowPhone(true)}
          onOpenProfile={() => setShowProfile(true)}
          onOpenCareer={() => {
            setCareerInitialTab('ladder');
            setShowCareer(true);
          }}
          onToggleSound={toggleSound}
        />
      )}

      {inGame && hudSim.status === 'day_complete' && (
        <DayCompleteModal
          sim={hudSim}
          language={language}
          avatarConfig={progress.avatarConfig}
          promotedToTitle={promotedRankTitle}
          onNegotiateRaise={handleNegotiateRaise}
          onOpenShop={() => {
            setCareerInitialTab('shop');
            setShowCareer(true);
          }}
          onNextDay={startNextDay}
          onSaveAndHome={() => setInGame(false)}
        />
      )}

      {inGame && hudSim.status === 'game_over' && hudSim.gameOverEnding && (
        <GameOverModal
          endingId={hudSim.gameOverEnding}
          day={hudSim.day}
          rankId={hudSim.rankId}
          avatarConfig={progress.avatarConfig}
          decisionsCount={hudSim.tasksCompleted}
          score={hudSim.score}
          finalMetrics={{
            kpiCurrent: hudSim.kpiCurrent,
            kpiTarget: hudSim.kpiTarget,
            energy: hudSim.energy,
            stress: hudSim.stress,
            bossSuspicion: hudSim.bossSuspicion,
            warnings: hudSim.warnings,
          }}
          isNewEnding={isNewEnding}
          reviveUsed={hudSim.reviveUsed}
          language={language}
          onRevive={handleRevive}
          onRestart={startNewShift}
          onOpenEndings={() => setShowEndings(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
      )}

      {showEndings && (
        <EndingsModal
          unlockedEndings={progress.unlockedEndings}
          language={language}
          onClose={() => setShowEndings(false)}
        />
      )}

      {showRoster && (
        <RosterModal
          encounters={progress.encounters}
          language={language}
          onClose={() => setShowRoster(false)}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          currentUserId={account?.user.id ?? null}
          language={language}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showProfile && (
        <ProfileModal
          progress={progress}
          account={account}
          onSaveProfile={handleSaveProfile}
          onChangePassword={handleChangePassword}
          onLogoutAll={handleLogoutAll}
          onDeleteAccount={handleDeleteAccount}
          onOpenAuth={() => {
            setShowProfile(false);
            setShowAuth(true);
          }}
          onLogout={handleLogout}
          onClose={() => setShowProfile(false)}
        />
      )}

      {showAuth && (
        <AuthModal
          language={language}
          guestProgress={progress}
          onSuccess={handleAuthSuccess}
          onClose={() => setShowAuth(false)}
        />
      )}

      {showCareer && (
        <CareerModal
          rankId={inGame ? hudSim.rankId : resumableSave?.rankId ?? 'intern'}
          careerXp={inGame ? hudSim.careerXp : resumableSave?.careerXp ?? progress.careerXp ?? 0}
          raisePercent={inGame ? hudSim.raisePercent : resumableSave?.raisePercent ?? 0}
          wallet={inGame ? hudSim.wallet : resumableSave?.wallet ?? progress.wallet ?? 0}
          warnings={inGame ? hudSim.warnings : resumableSave?.warnings ?? 0}
          upgrades={inGame ? hudSim.upgrades : resumableSave?.upgrades ?? progress.upgrades ?? DEFAULT_UPGRADES}
          language={language}
          initialTab={careerInitialTab}
          onBuyUpgrade={handleBuyUpgrade}
          onClose={() => setShowCareer(false)}
        />
      )}

      {showHelp && (
        <HelpModal
          language={language}
          onReplayTutorial={() => {
            try {
              window.localStorage.removeItem(TUTORIAL_DONE_KEY);
            } catch {
              // Ignore
            }
            setTutorialStep(1);
          }}
          onClose={() => setShowHelp(false)}
        />
      )}

      {inGame && isPaused && (
        <PauseModal
          day={hudSim.day}
          language={language}
          soundEnabled={soundEnabled}
          onResume={() => setIsPaused(false)}
          onOpenCareer={() => {
            setIsPaused(false);
            setCareerInitialTab('ladder');
            setShowCareer(true);
          }}
          onOpenRoster={() => {
            setIsPaused(false);
            setShowRoster(true);
          }}
          onOpenProfile={() => {
            setIsPaused(false);
            setShowProfile(true);
          }}
          onOpenHelp={() => {
            setIsPaused(false);
            setShowHelp(true);
          }}
          onToggleLanguage={toggleLanguage}
          onToggleSound={toggleSound}
          onGoHome={() => {
            setIsPaused(false);
            setShowPhone(false);
            setActiveStationMiniGame(null);
            setInGame(false);
          }}
        />
      )}

      {inGame && showPhone && (
        <PhoneDrawer
          sim={hudSim}
          life={hudLife}
          language={language}
          unlockedEndingsCount={progress.unlockedEndings.length}
          onBuyUpgrade={handleBuyUpgrade}
          onOpenProfile={() => setShowProfile(true)}
          onOpenRoster={() => setShowRoster(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenEndings={() => setShowEndings(true)}
          onOpenCareer={() => {
            setCareerInitialTab('ladder');
            setShowCareer(true);
          }}
          onOpenHelp={() => setShowHelp(true)}
          onClose={() => setShowPhone(false)}
        />
      )}

      {inGame && activeStationMiniGame && (
        <StationMiniGameModal
          stationId={activeStationMiniGame}
          language={language}
          bossDistance={(() => {
            const boss = hudSim.npcs.find((n) => n.isBoss);
            return boss
              ? Math.hypot(boss.x - hudSim.player.x, boss.z - hudSim.player.z)
              : hudSim.bossDistanceToDesk;
          })()}
          bossAlert={hudSim.npcs.some((n) => n.isBoss && n.alertState === 'spotted')}
          bossSuspicion={hudSim.bossSuspicion}
          onCoffeeBrew={(quality) => {
            const next = applyCoffeeBrewResult(simRef.current, quality);
            simRef.current = next;
            setHudSim(next);
            if (quality === 'spill') {
              playError(soundEnabled);
            } else {
              playPowerUp(soundEnabled);
              sceneRef.current?.spawnBurst(next.player.x, next.player.z, 0xf59e0b, 14);
            }
          }}
          onLoungeChill={(quality) => {
            const next = applyLoungeChillResult(simRef.current, quality);
            simRef.current = next;
            setHudSim(next);
            playPowerUp(soundEnabled);
            sceneRef.current?.spawnBurst(next.player.x, next.player.z, 0xa78bfa, 14);
          }}
          onStationTaskSolved={(payload) => {
            handleSolveWork({
              correct: payload.correct,
              kpiGain: payload.kpiGain,
              scoreGain: payload.scoreGain,
              stressDelta: payload.stressDelta,
              suspicionDelta: payload.suspicionDelta,
              teamDelta: payload.teamDelta,
              stationId: payload.stationId,
              toastText: payload.toastText,
            });
          }}
          onClose={() => setActiveStationMiniGame(null)}
        />
      )}
      </div>

      {/* Outside-capture Streamer Control Panel when in TikTok LIVE Mode */}
      {liveMode && (
        <LiveControlDock
          session={hudLiveSession}
          tiktokStatus={tiktokStatus}
          language={language}
          bridgeConnected={liveBridgeConnected}
          showSafeZones={showSafeZones}
          autoDemoCrowd={autoDemoCrowd}
          onConnectTikTok={handleConnectTikTok}
          onDisconnectTikTok={handleDisconnectTikTok}
          onTriggerEvent={dispatchLiveEvent}
          onToggleSafeZones={() => setShowSafeZones((v) => !v)}
          onToggleAutoDemo={() => setAutoDemoCrowd((v) => !v)}
          onResetLiveSession={() => {
            const fresh = createInitialLiveSession();
            liveSessionRef.current = fresh;
            setHudLiveSession(fresh);
          }}
          onExitLiveMode={() => {
            setAutoDemoCrowd(false);
            setLiveMode(false);
          }}
        />
      )}
    </div>
  );
}

export default App;
