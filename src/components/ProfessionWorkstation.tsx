import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart2,
  CheckCircle2,
  ChevronDown,
  Code2,
  Coffee,
  EyeOff,
  FileSpreadsheet,
  Flame,
  Footprints,
  Heart,
  Lock,
  Megaphone,
  MonitorOff,
  Receipt,
  Rocket,
  ServerCrash,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Wallet,
  XCircle,
} from 'lucide-react';
import { CHARACTERS } from '../engine/characters';
import { formatSalary } from '../engine/ranks';
import { Language, LocalizedText } from '../engine/types';
import { OfficeSimState, WorkstationApp } from '../game3d/types';
import { CHILL_POSTS } from '../game3d/workTasksData';
import { PROFESSION_META } from '../lifeSim/lifeEngine';
import { generateSpreadsheetPuzzle, SpreadsheetPuzzle } from '../lifeSim/professionTasks';
import {
  AdsCampaignRound,
  CodeBugRound,
  ExpenseVoucherRound,
  generateAdsCampaignRound,
  generateCodeBugRound,
  generateExpenseVoucherRound,
  generateModerationRound,
  generateServerRackRound,
  generateVatInvoiceRound,
  ModerationRound,
  ServerRackRound,
  VatInvoiceRound,
} from '../lifeSim/workMiniGames';
import { ProfessionId } from '../lifeSim/types';
import { LiveSessionState } from '../live/liveEngine';
import { CharacterAvatar } from './CharacterAvatar';
import { LiveCommunityFooter } from './TikTokLiveOverlay';

interface ProfessionWorkstationProps {
  sim: OfficeSimState;
  profession: ProfessionId;
  language: Language;
  clockStr?: string;
  liveMode?: boolean;
  compactMode?: boolean;
  liveSession?: LiveSessionState;
  onSwitchApp: (app: WorkstationApp) => void;
  onPanicAltTab: () => void;
  onStandUpRoam: () => void;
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
  onSkillEspresso: () => void;
  onSkillFakeExcel: () => void;
  onSkillTeamBackup: () => void;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

type ProTab = 0 | 1 | 2 | 'chill';

export function ProfessionWorkstation({
  sim,
  profession,
  language,
  clockStr,
  liveMode = false,
  compactMode = false,
  liveSession,
  onSwitchApp,
  onPanicAltTab,
  onStandUpRoam,
  onSolveWork,
  onChillClick,
  onSkillEspresso,
  onSkillFakeExcel,
  onSkillTeamBackup,
}: ProfessionWorkstationProps) {
  const [activeTab, setActiveTab] = useState<ProTab>(0);
  const [sheetExpanded, setSheetExpanded] = useState(true);
  const effectiveTab: ProTab = sim.activeApp === 'chill' ? 'chill' : activeTab;
  const isCompact = compactMode || liveMode;

  const compactTabLabels: [string, string, string] =
    profession === 'engineering'
      ? ['Bug', 'Deploy', 'Server']
      : profession === 'finance'
        ? ['VAT', 'Excel', 'Chi']
        : ['Ads', 'Trend', 'Lọc'];

  // Procedural Interactive Mini-Games State
  const [bugRound, setBugRound] = useState<CodeBugRound>(() => generateCodeBugRound());
  const [pickedBugLine, setPickedBugLine] = useState<number | null>(null);
  const [serverRound, setServerRound] = useState<ServerRackRound>(() => generateServerRackRound());

  const [vatRound, setVatRound] = useState<VatInvoiceRound>(() => generateVatInvoiceRound());
  const [sheetPuzzle, setSheetPuzzle] = useState<SpreadsheetPuzzle>(() =>
    generateSpreadsheetPuzzle()
  );
  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [expenseRound, setExpenseRound] = useState<ExpenseVoucherRound>(() =>
    generateExpenseVoucherRound()
  );

  const [adsRound, setAdsRound] = useState<AdsCampaignRound>(() => generateAdsCampaignRound());
  const [modRound, setModRound] = useState<ModerationRound>(() => generateModerationRound());

  const [chills] = useState(() => shuffleArray(CHILL_POSTS));
  const [chillIdx, setChillIdx] = useState(0);

  // Live Timing Needle for Deploy CI/CD (IT Tab 1) & Trend Catcher (Marketing Tab 1)
  const [needlePos, setNeedlePos] = useState(15);
  const needleActive =
    sheetExpanded &&
    effectiveTab === 1 &&
    (profession === 'engineering' || profession === 'marketing');

  useEffect(() => {
    if (!needleActive) return;
    let raf = 0;
    const start = performance.now();
    const speed = profession === 'engineering' ? 3.2 : 2.9;
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      setNeedlePos(50 + Math.sin(t * speed) * 46);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [needleActive, profession]);

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const lockRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, []);

  const meta = PROFESSION_META[profession];

  const bossAlertLevel = useMemo(() => {
    if (sim.bossBehindDesk) return 'danger';
    if (sim.bossDistanceToDesk <= 7.2) return 'warn';
    return 'safe';
  }, [sim.bossBehindDesk, sim.bossDistanceToDesk]);

  const scheduleNext = (onReset: () => void, delayMs = 650) => {
    timersRef.current.push(
      window.setTimeout(() => {
        lockRef.current = false;
        setFeedback(null);
        onReset();
      }, delayMs)
    );
  };

  const resolveOutcome = (
    ok: boolean,
    kpiGain: number,
    clue: string,
    goodMsg: LocalizedText,
    badMsg: LocalizedText,
    advance: () => void,
    stressDelta?: number
  ) => {
    if (lockRef.current || feedback !== null) return;
    lockRef.current = true;
    setFeedback({ ok, text: clue });
    onSolveWork({
      correct: ok,
      kpiGain: ok ? kpiGain : 0,
      scoreGain: ok ? Math.max(80, kpiGain * 9) : 0,
      stressDelta: stressDelta ?? (ok ? 2 : 7),
      suspicionDelta: ok ? -6 : 9,
      toastText: ok ? goodMsg : badMsg,
    });
    scheduleNext(advance, 650);
  };

  const handleTapCodeLine = (lineIdx: number) => {
    if (lockRef.current || feedback !== null) return;
    setPickedBugLine(lineIdx);
    const ok = lineIdx === bugRound.buggyLineIndex;
    resolveOutcome(
      ok,
      bugRound.kpiReward,
      bugRound.hint[language],
      { vi: `Hotfix chuẩn! (+${bugRound.kpiReward} KPI)`, en: `Bug hotfixed! (+${bugRound.kpiReward} KPI)` },
      { vi: `Chọn nhầm dòng ${lineIdx + 1}!`, en: `Wrong line ${lineIdx + 1}!` },
      () => {
        setPickedBugLine(null);
        setBugRound(generateCodeBugRound());
      }
    );
  };

  const handleDeployTiming = () => {
    if (lockRef.current || feedback !== null) return;
    const dist = Math.abs(needlePos - 50);
    const isPerfect = dist <= 12;
    const isGood = dist <= 24;
    const ok = isPerfect || isGood;
    const gain = isPerfect ? 22 : isGood ? 14 : 0;
    const clue = isPerfect
      ? language === 'vi'
        ? 'Deploy xanh mượt 100% Zero-Downtime!'
        : 'Clean Zero-Downtime Production Deploy!'
      : isGood
        ? language === 'vi'
          ? 'Deploy ổn định lên Staging!'
          : 'Deployed cleanly!'
        : language === 'vi'
          ? 'Trượt nhịp pipeline — Server phải Rollback!'
          : 'Missed deploy window — Rollback triggered!';
    resolveOutcome(
      ok,
      gain,
      clue,
      { vi: `${isPerfect ? 'Perfect Deploy!' : 'Deploy OK!'} (+${gain} KPI)`, en: `Shipped! (+${gain} KPI)` },
      { vi: 'Deploy lỗi phải Rollback!', en: 'Deploy rollback!' },
      () => {}
    );
  };

  const handleTapServerNode = (nodeId: string) => {
    if (lockRef.current || feedback !== null) return;
    const target = serverRound.nodes.find((n) => n.id === nodeId);
    if (!target || target.fixed) return;

    if (!target.hot) {
      onSolveWork({
        correct: false,
        kpiGain: 0,
        scoreGain: 0,
        stressDelta: 5,
        suspicionDelta: 4,
        toastText: {
          vi: `${target.label} đang chạy khỏe, bấm nhầm!`,
          en: `${target.label} was healthy!`,
        },
      });
      return;
    }

    const updated = serverRound.nodes.map((n) =>
      n.id === nodeId ? { ...n, hot: false, fixed: true, cpuPct: 24 } : n
    );
    setServerRound({ ...serverRound, nodes: updated });

    const remainingHot = updated.filter((n) => n.hot).length;
    if (remainingHot === 0) {
      resolveOutcome(
        true,
        serverRound.kpiReward,
        language === 'vi' ? 'Đã hạ nhiệt toàn bộ cụm Server!' : 'All hot servers cooled down!',
        { vi: `Cứu cụm Server! (+${serverRound.kpiReward} KPI)`, en: `Cluster stabilized! (+${serverRound.kpiReward} KPI)` },
        { vi: 'Server quá tải!', en: 'Server overload!' },
        () => setServerRound(generateServerRackRound())
      );
    }
  };

  const resolveExcel = (isCorrect: boolean) => {
    if (lockRef.current || feedback !== null) return;
    const ok = selectedRow === sheetPuzzle.buggyRowIndex && isCorrect;
    const row = sheetPuzzle.rows[sheetPuzzle.buggyRowIndex];
    resolveOutcome(
      ok,
      sheetPuzzle.kpiReward,
      language === 'vi'
        ? `Dòng lệch: "${row.label.vi}" (${row.actual} - ${row.planned} = ${row.expectedDiff})`
        : `Mismatch: "${row.label.en}" (${row.actual} - ${row.planned} = ${row.expectedDiff})`,
      { vi: `Đối soát sổ cái chuẩn! (+${sheetPuzzle.kpiReward} KPI)`, en: `Ledger reconciled! (+${sheetPuzzle.kpiReward} KPI)` },
      { vi: 'Đối soát sai dòng hoặc lệch số liệu!', en: 'Wrong row or calculation!' },
      () => {
        setSelectedRow(null);
        setSheetPuzzle(generateSpreadsheetPuzzle());
      }
    );
  };

  const toggleAdPaused = (adId: string) => {
    if (lockRef.current || feedback !== null) return;
    setAdsRound((curr) => ({
      ...curr,
      ads: curr.ads.map((a) => (a.id === adId ? { ...a, paused: !a.paused } : a)),
    }));
  };

  const handleSubmitAds = () => {
    if (lockRef.current || feedback !== null) return;
    const allCorrect = adsRound.ads.every((a) => (a.roas < 2.0 ? a.paused : !a.paused));
    resolveOutcome(
      allCorrect,
      adsRound.kpiReward,
      allCorrect
        ? language === 'vi'
          ? 'Đã tắt hết Ads lỗ (<2.0x) & giữ Ads lãi!'
          : 'Paused all losing ads (<2.0x) & kept winners!'
        : language === 'vi'
          ? 'Mẹo: Tắt Ads có ROAS < 2.0x và Bật Ads ≥ 2.0x!'
          : 'Tip: Pause ROAS < 2.0x and keep ROAS >= 2.0x ON!',
      { vi: `Tối ưu ROAS đỉnh! (+${adsRound.kpiReward} KPI)`, en: `ROAS Optimized! (+${adsRound.kpiReward} KPI)` },
      { vi: 'Cắt nhầm Ads lãi hoặc để sót Ads lỗ!', en: 'Suboptimal ad toggles!' },
      () => setAdsRound(generateAdsCampaignRound())
    );
  };

  const handleTrendDrop = () => {
    if (lockRef.current || feedback !== null) return;
    const dist = Math.abs(needlePos - 50);
    const isViral = dist <= 12;
    const isGood = dist <= 24;
    const ok = isViral || isGood;
    const gain = isViral ? 22 : isGood ? 14 : 0;
    resolveOutcome(
      ok,
      gain,
      isViral
        ? language === 'vi'
          ? 'Lên Xu Hướng TikTok #1! Reach nổ tung!'
          : 'Hit Viral Peak! Reach exploded!'
        : isGood
          ? language === 'vi'
            ? 'Bài đăng bắt trend ổn, tương tác tốt!'
            : 'Nice engagement boost!'
          : language === 'vi'
            ? 'Đăng trượt giờ vàng — flop mất tương tác!'
            : 'Missed peak window — low reach!',
      { vi: `${isViral ? 'Bắt Trend #1!' : 'Post Ổn!'} (+${gain} KPI)`, en: `Trend caught! (+${gain} KPI)` },
      { vi: 'Đăng hụt khung giờ vàng!', en: 'Missed viral wave!' },
      () => {}
    );
  };

  const handleTapComment = (commentId: string) => {
    if (lockRef.current || feedback !== null) return;
    const target = modRound.comments.find((c) => c.id === commentId);
    if (!target || target.hidden) return;

    if (!target.isSpam) {
      onSolveWork({
        correct: false,
        kpiGain: 0,
        scoreGain: 0,
        stressDelta: 6,
        suspicionDelta: 5,
        toastText: {
          vi: 'Ấn nhầm khách thật hỏi mua hàng rồi!',
          en: 'You hid a real customer comment!',
        },
      });
      return;
    }

    const updated = modRound.comments.map((c) =>
      c.id === commentId ? { ...c, hidden: true } : c
    );
    setModRound({ ...modRound, comments: updated });

    const remainingSpam = updated.filter((c) => c.isSpam && !c.hidden).length;
    if (remainingSpam === 0) {
      resolveOutcome(
        true,
        modRound.kpiReward,
        language === 'vi' ? 'Đã dọn sạch toàn bộ Seeding/Spam trên Page!' : 'Page cleaned of all spam!',
        { vi: `Dọn sạch Seeding! (+${modRound.kpiReward} KPI)`, en: `Spam cleared! (+${modRound.kpiReward} KPI)` },
        { vi: 'Còn sót spam!', en: 'Spam left!' },
        () => setModRound(generateModerationRound())
      );
    }
  };

  const switchToTab = (tab: ProTab) => {
    if (lockRef.current) return;
    setFeedback(null);
    if (tab === 'chill') {
      setActiveTab('chill');
      onSwitchApp('chill');
    } else {
      setActiveTab(tab);
      if (sim.activeApp === 'chill') {
        onSwitchApp('excel');
      }
    }
  };

  const tabIcons =
    profession === 'engineering'
      ? [Code2, Rocket, ServerCrash]
      : profession === 'finance'
        ? [Receipt, FileSpreadsheet, Wallet]
        : [BarChart2, Megaphone, ShieldAlert];

  const isLightSoftware = effectiveTab === 'chill' || profession !== 'engineering';
  const softwareHeaderBg =
    effectiveTab === 'chill'
      ? 'bg-slate-200 text-slate-900 border-slate-300'
      : profession === 'finance'
        ? 'bg-[#217346] text-white border-[#1a5c38]'
        : profession === 'marketing'
          ? 'bg-[#1877f2] text-white border-[#1261c9]'
          : 'bg-[#252526] text-slate-200 border-[#333333]';

  const currentPost = chills[chillIdx % chills.length];

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center safe-bottom ${
        isCompact ? 'px-1.5 pb-1.5' : 'px-2 pb-2 sm:px-4 sm:pb-3'
      }`}
    >
      {liveMode && liveSession && (
        <div className="mb-1.5 w-full max-w-[850px]">
          <LiveCommunityFooter session={liveSession} language={language} />
        </div>
      )}

      {/* Compact 9:16 Collapsed Floating Tab Dock */}
      {isCompact && !sheetExpanded ? (
        <div className="pointer-events-auto flex w-full max-w-[850px] items-center justify-between gap-1 rounded-2xl border border-white/75 bg-slate-950/82 px-2 py-1.5 text-white shadow-2xl backdrop-blur-lg">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              bossAlertLevel === 'danger'
                ? 'animate-ping bg-rose-500'
                : bossAlertLevel === 'warn'
                  ? 'animate-pulse bg-amber-400'
                  : 'bg-emerald-400'
            }`}
          />

          <div className="flex min-w-0 flex-1 items-center gap-1">
            {([0, 1, 2] as const).map((slot) => {
              const Icon = tabIcons[slot];
              const active = effectiveTab === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    switchToTab(slot);
                    setSheetExpanded(true);
                  }}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-black transition ${
                    active
                      ? 'bg-sky-500 text-white shadow'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{compactTabLabels[slot]}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                switchToTab('chill');
                setSheetExpanded(true);
              }}
              className={`flex flex-1 items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-black transition ${
                effectiveTab === 'chill'
                  ? 'bg-rose-500 text-white shadow'
                  : 'bg-rose-500/20 text-rose-200 hover:bg-rose-500/35'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
              <span>Chill</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab(1);
              onPanicAltTab();
            }}
            className={`game-btn-3d shrink-0 rounded-xl border-b-2 border-amber-700 bg-amber-400 px-2 py-1.5 text-[10px] font-black text-slate-950 ${
              bossAlertLevel === 'danger' ? 'animate-pulse ring-2 ring-rose-500' : ''
            }`}
          >
            ALT+TAB
          </button>

          <button
            type="button"
            onClick={onStandUpRoam}
            className="game-btn-3d inline-flex shrink-0 items-center gap-0.5 rounded-xl border-b-2 border-sky-700 bg-sky-500 px-2 py-1.5 text-[10px] font-black text-white"
          >
            <Footprints className="h-3 w-3" />
            3D
          </button>
        </div>
      ) : (
        <>
          {/* Floating Boss Radar Strip above Monitor (Desktop only) */}
          {!isCompact && (
            <div className="pointer-events-auto mb-1.5 flex w-full max-w-[850px] items-center justify-between gap-2 rounded-2xl border border-white/90 bg-white/92 px-3 py-1.5 text-slate-900 shadow-lg backdrop-blur-md">
              <div className="flex min-w-0 flex-1 items-center gap-2 text-xs font-black">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    bossAlertLevel === 'danger'
                      ? 'animate-ping bg-rose-500'
                      : bossAlertLevel === 'warn'
                        ? 'animate-pulse bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                />
                <span
                  className={`truncate ${
                    bossAlertLevel === 'danger'
                      ? 'text-rose-600'
                      : bossAlertLevel === 'warn'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {bossAlertLevel === 'danger'
                    ? language === 'vi'
                      ? 'SẾP MINH ĐANG SAU LƯNG! ALT+TAB!'
                      : 'BOSS BEHIND YOU! ALT+TAB!'
                    : bossAlertLevel === 'warn'
                      ? language === 'vi'
                        ? `Sếp đang đi tới (${sim.bossDistanceToDesk.toFixed(1)}m)`
                        : `Boss approaching (${sim.bossDistanceToDesk.toFixed(1)}m)`
                      : `${meta.title[language]} • ${
                          language === 'vi' ? 'Sếp đang ở xa' : 'Coast is clear'
                        }`}
                </span>
              </div>

              <button
                type="button"
                onClick={onStandUpRoam}
                className="game-btn-3d inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-sky-300 border-b-2 border-b-sky-400 bg-sky-50 px-2.5 py-1 text-[11px] font-black text-sky-800 hover:bg-sky-100"
              >
                <Footprints className="h-3.5 w-3.5" />
                {language === 'vi' ? '[F] Đứng dậy đi lại 3D' : '[F] Stand & Walk 3D'}
              </button>
            </div>
          )}

          {/* Physical Monitor (Desktop) OR Frosted Translucent Glass Sheet (9:16 Compact) */}
          <div
            className={`pointer-events-auto flex w-full max-w-[850px] flex-col overflow-hidden ${
              isCompact
                ? 'rounded-2xl border border-white/75 bg-slate-950/70 shadow-2xl backdrop-blur-lg'
                : 'monitor-bezel rounded-[24px] border-[5px] border-zinc-900 bg-zinc-900'
            }`}
          >
            {/* Compact 9:16 Single-Line Boss Radar + Skills + Collapse + 3D Map Header */}
            {isCompact && (
              <div className="flex items-center justify-between gap-1.5 bg-slate-950/85 px-2.5 py-1 text-white">
                <div className="flex min-w-0 items-center gap-1.5 text-[10px] font-black">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      bossAlertLevel === 'danger'
                        ? 'animate-ping bg-rose-500'
                        : bossAlertLevel === 'warn'
                          ? 'animate-pulse bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                  />
                  <span
                    className={`truncate ${
                      bossAlertLevel === 'danger'
                        ? 'text-rose-300'
                        : bossAlertLevel === 'warn'
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                    }`}
                  >
                    {bossAlertLevel === 'danger'
                      ? language === 'vi'
                        ? 'SẾP SAU LƯNG!'
                        : 'BOSS BEHIND!'
                      : bossAlertLevel === 'warn'
                        ? language === 'vi'
                          ? `Sếp ${sim.bossDistanceToDesk.toFixed(1)}m`
                          : `Boss ${sim.bossDistanceToDesk.toFixed(1)}m`
                        : language === 'vi'
                          ? 'Sếp xa'
                          : 'Safe'}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={sim.skills.espresso <= 0}
                    onClick={onSkillEspresso}
                    className="inline-flex items-center gap-0.5 rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[9.5px] font-black text-amber-200 disabled:opacity-35"
                  >
                    ☕{sim.skills.espresso}
                  </button>
                  <button
                    type="button"
                    disabled={sim.skills.fakeExcel <= 0}
                    onClick={onSkillFakeExcel}
                    className="inline-flex items-center gap-0.5 rounded-md bg-sky-400/20 px-1.5 py-0.5 text-[9.5px] font-black text-sky-200 disabled:opacity-35"
                  >
                    👁️{sim.skills.fakeExcel}
                  </button>
                  <button
                    type="button"
                    disabled={sim.skills.teamBackup <= 0}
                    onClick={onSkillTeamBackup}
                    className="inline-flex items-center gap-0.5 rounded-md bg-emerald-400/20 px-1.5 py-0.5 text-[9.5px] font-black text-emerald-200 disabled:opacity-35"
                  >
                    ✨{sim.skills.teamBackup}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheetExpanded(false)}
                    className="inline-flex items-center gap-0.5 rounded-md bg-white/15 px-1.5 py-0.5 text-[9.5px] font-black text-white hover:bg-white/25"
                  >
                    <ChevronDown className="h-3 w-3" />
                    {language === 'vi' ? 'Thu gọn' : 'Hide'}
                  </button>
                  <button
                    type="button"
                    onClick={onStandUpRoam}
                    className="inline-flex items-center gap-0.5 rounded-md bg-sky-500 px-1.5 py-0.5 text-[9.5px] font-black text-white"
                  >
                    <Footprints className="h-3 w-3" />
                    3D
                  </button>
                </div>
              </div>
            )}

            {/* Top Monitor Webcam Bezel (Desktop only) */}
            {!isCompact && (
              <div className="flex items-center justify-between bg-zinc-900 px-3 py-1 text-[10px] font-bold text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-500/80" />
                  <span className="h-2 w-2 rounded-full bg-amber-400/80" />
                  <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                  <span className="ml-1 text-zinc-300">
                    {profession === 'engineering'
                      ? 'VS Code — office-survivor'
                      : profession === 'finance'
                        ? 'MISA & Excel Pro 365'
                        : 'Meta Business Suite'}
                  </span>
                </div>
                <div className="h-1.5 w-1.5 rounded-full bg-zinc-700 ring-1 ring-zinc-600" />
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sky-400">
                    KPI {Math.floor(sim.kpiCurrent)}/{sim.kpiTarget}
                  </span>
                  {clockStr && <span className="font-mono text-zinc-300">{clockStr}</span>}
                </div>
              </div>
            )}

            {/* Inner Screen Container */}
            <div
              className={`flex flex-col overflow-hidden ${
                isCompact
                  ? isLightSoftware
                    ? 'bg-white/88 text-slate-900 backdrop-blur-md'
                    : 'bg-[#1a1d24]/86 text-slate-100 backdrop-blur-md'
                  : `rounded-xl ${isLightSoftware ? 'bg-[#f4f6f9] text-slate-900' : 'bg-[#1e1e1e] text-slate-100'}`
              }`}
            >
              {/* App Ribbon / Software Tab Header */}
              <div
                className={`flex items-center justify-between gap-1 border-b px-2 py-1 ${softwareHeaderBg}`}
              >
                <div
                  className={
                    isCompact
                      ? 'grid min-w-0 flex-1 grid-cols-4 gap-1'
                      : 'no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto'
                  }
                >
                  {([0, 1, 2] as const).map((slot) => {
                    const Icon = tabIcons[slot];
                    const active = effectiveTab === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => switchToTab(slot)}
                        className={`flex items-center justify-center gap-1 rounded-lg py-1 font-extrabold transition ${
                          isCompact ? 'px-1 text-[10.5px]' : 'shrink-0 px-2.5 text-xs gap-1.5'
                        } ${
                          active
                            ? profession === 'engineering'
                              ? 'bg-[#1e1e1e] text-sky-300 shadow-inner ring-1 ring-sky-500/40'
                              : 'bg-white text-slate-900 shadow-sm'
                            : effectiveTab === 'chill'
                              ? 'text-slate-600 hover:bg-black/5 hover:text-slate-900'
                              : profession === 'engineering'
                                ? 'text-slate-400 hover:bg-black/20 hover:text-white'
                                : 'text-white/85 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {isCompact ? compactTabLabels[slot] : meta.tabLabels[slot][language]}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => switchToTab('chill')}
                    className={`flex items-center justify-center gap-1 rounded-lg py-1 font-extrabold transition ${
                      isCompact ? 'px-1 text-[10.5px]' : 'shrink-0 px-2.5 text-xs gap-1.5'
                    } ${
                      effectiveTab === 'chill'
                        ? 'bg-rose-500 text-white shadow'
                        : profession === 'engineering'
                          ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/35'
                          : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    <Smartphone className="h-3 w-3 shrink-0" />
                    <span>{isCompact ? 'Chill' : 'ChillFeed'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(1);
                    onPanicAltTab();
                  }}
                  className="game-btn-3d flex shrink-0 items-center gap-1 rounded-lg border-b-2 border-amber-700 bg-amber-400 px-2 py-1 text-[10px] font-black text-slate-950 hover:bg-amber-300 sm:px-2.5 sm:text-[11px]"
                >
                  <MonitorOff className="h-3.5 w-3.5" />
                  <span>{isCompact ? 'ALT+TAB' : '[Tab] ALT+TAB'}</span>
                </button>
              </div>

              {/* Active Mini-Game Viewport */}
              <div
                className={`no-scrollbar overflow-y-auto ${
                  isCompact ? 'min-h-[125px] max-h-[34dvh] p-2.5' : 'min-h-[210px] max-h-[38vh] p-3 sm:p-4'
                }`}
              >
                {effectiveTab === 'chill' ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] text-slate-500 shadow-xs">
                      <Lock className="h-3 w-3 text-emerald-600" />
                      <span className="font-mono">https://chillfeed.vn/trending</span>
                    </div>

                    {sim.bossDistanceToDesk <= 6.5 && (
                      <div className="flex items-center gap-2 rounded-2xl border-2 border-rose-500 bg-rose-500 p-2 text-xs font-black text-white animate-pulse">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>
                          {language === 'vi'
                            ? 'Sếp đang tiến lại gần — Bấm ALT+TAB che màn hình ngay!'
                            : 'Boss nearby — Hit ALT+TAB to hide screen!'}
                        </span>
                      </div>
                    )}

                    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-black text-rose-600">{currentPost.author}</span>
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                          {currentPost.tag[language]}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-semibold text-slate-900 sm:text-sm">
                        {currentPost.content[language]}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2">
                        <span className="text-xs font-bold text-slate-500">
                          ❤️ {currentPost.likes.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onChillClick();
                            setChillIdx((i) => i + 1);
                          }}
                          className="game-btn-3d inline-flex items-center gap-1.5 rounded-xl border-b-2 border-rose-700 bg-rose-500 px-3.5 py-1.5 text-xs font-black text-white hover:bg-rose-400"
                        >
                          <Heart className="h-3.5 w-3.5 fill-current" />
                          {language === 'vi' ? 'Thả tim xả Stress (-11)' : 'Chill Scroll (-11)'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : feedback ? (
                  <div
                    className={`flex items-center gap-2.5 rounded-2xl border-2 p-3 text-xs font-extrabold sm:text-sm ${
                      feedback.ok
                        ? isLightSoftware
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                        : isLightSoftware
                          ? 'border-rose-300 bg-rose-50 text-rose-900'
                          : 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                    }`}
                  >
                    {feedback.ok ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                ) : profession === 'engineering' ? (
                  /* ================= 1. IT DEV INTERACTIVE MINI-GAMES ================= */
                  effectiveTab === 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-black text-sky-300">
                          {language === 'vi'
                            ? `👆 Chạm trực tiếp vào dòng code bị lỗi (${bugRound.fileName}):`
                            : `👆 Tap the buggy line directly (${bugRound.fileName}):`}
                        </span>
                        <span className="rounded bg-[#007acc] px-2 py-0.5 text-[10px] font-black text-white">
                          +{bugRound.kpiReward} KPI
                        </span>
                      </div>
                      <div className="overflow-hidden rounded-xl border border-[#3c3c3c] bg-[#141414] font-mono text-[11px] sm:text-xs">
                        {bugRound.lines.map((line, i) => {
                          const isPicked = pickedBugLine === i;
                          const isRight = isPicked && i === bugRound.buggyLineIndex;
                          const isWrong = isPicked && i !== bugRound.buggyLineIndex;
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => handleTapCodeLine(i)}
                              className={`flex w-full items-start gap-2 border-b border-white/5 px-2.5 py-1.5 text-left transition last:border-b-0 ${
                                isRight
                                  ? 'bg-emerald-600/35 text-emerald-200'
                                  : isWrong
                                    ? 'bg-rose-600/35 text-rose-200'
                                    : 'text-sky-200 hover:bg-[#007acc]/25 active:bg-[#007acc]/40'
                              }`}
                            >
                              <span className="w-4 shrink-0 select-none text-zinc-500">{i + 1}</span>
                              <span className="min-w-0 break-all whitespace-pre-wrap">{line}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : effectiveTab === 1 ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-black text-indigo-300">
                          {language === 'vi'
                            ? '🚀 Canh thanh CI/CD vào vùng xanh lá để Deploy!'
                            : '🚀 Tap DEPLOY inside the green pipeline zone!'}
                        </span>
                        <span className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-black text-white">
                          +22 KPI
                        </span>
                      </div>

                      <div className="relative h-9 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950">
                        <div
                          className="absolute inset-y-0 bg-sky-500/25"
                          style={{ left: '26%', width: '48%' }}
                        />
                        <div
                          className="absolute inset-y-0 bg-emerald-500/50"
                          style={{ left: '38%', width: '24%' }}
                        />
                        <div
                          className="absolute inset-y-0 w-2 -translate-x-1/2 rounded bg-white shadow-[0_0_12px_white]"
                          style={{ left: `${needlePos}%` }}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleDeployTiming}
                        className="game-btn-3d flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-indigo-800 bg-indigo-500 py-2.5 text-xs font-black text-white shadow hover:bg-indigo-400 sm:text-sm"
                      >
                        <Rocket className="h-4 w-4" />
                        {language === 'vi' ? 'DEPLOY PRODUCTION NGAY!' : 'DEPLOY NOW!'}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-black text-rose-300">
                          {language === 'vi'
                            ? '🔥 Bấm dập tắt tất cả Server quá tải (Đỏ):'
                            : '🔥 Tap all overheating (Red) servers to reboot:'}
                        </span>
                        <span className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white">
                          +{serverRound.kpiReward} KPI
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {serverRound.nodes.map((node) => (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => handleTapServerNode(node.id)}
                            className={`flex items-center justify-between rounded-xl border px-2 py-2 text-[11px] font-black transition active:scale-95 ${
                              node.hot
                                ? 'animate-pulse border-rose-400 bg-rose-600/35 text-rose-100 hover:bg-rose-600/50'
                                : node.fixed
                                  ? 'border-emerald-500/60 bg-emerald-500/25 text-emerald-200'
                                  : 'border-zinc-700 bg-zinc-800/80 text-zinc-300 hover:border-zinc-500'
                            }`}
                          >
                            <span className="flex items-center gap-1 truncate">
                              {node.hot && <Flame className="h-3 w-3 shrink-0 text-amber-300" />}
                              {node.label}
                            </span>
                            <span className="font-mono text-[10px] opacity-90">{node.cpuPct}%</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                ) : profession === 'finance' ? (
                  /* ================= 2. FINANCE INTERACTIVE MINI-GAMES ================= */
                  effectiveTab === 0 ? (
                    <div className="space-y-2.5">
                      <div className="rounded-2xl border-2 border-rose-300 bg-white p-2.5 text-xs shadow-sm sm:p-3">
                        <div className="flex items-center justify-between border-b border-rose-100 pb-1.5">
                          <div className="min-w-0">
                            <div className="text-[9px] font-black tracking-widest text-rose-600 uppercase">
                              HÓA ĐƠN VAT • {vatRound.vatRate}%
                            </div>
                            <div className="truncate font-black text-slate-900">{vatRound.vendor}</div>
                          </div>
                          <span className="shrink-0 rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                            +{vatRound.kpiReward} KPI
                          </span>
                        </div>
                        <div className="mt-1.5 font-mono text-[11px] text-slate-600">
                          MST: <strong className="text-slate-900">{vatRound.taxCode}</strong>
                        </div>
                        <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1.5 text-center text-[11px]">
                          <div>
                            <div className="text-[9px] font-bold text-slate-500">
                              {language === 'vi' ? 'Tiền hàng' : 'Subtotal'}
                            </div>
                            <div className="font-black text-slate-900">
                              {formatSalary(vatRound.subtotalVnd, language)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] font-bold text-slate-500">VAT</div>
                            <div className="font-black text-amber-700">
                              {formatSalary(vatRound.vatVnd, language)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] font-bold text-slate-500">
                              {language === 'vi' ? 'Tổng' : 'Total'}
                            </div>
                            <div className="font-black text-emerald-700">
                              {formatSalary(vatRound.totalVnd, language)}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            resolveOutcome(
                              !vatRound.isValid,
                              vatRound.kpiReward,
                              vatRound.clue[language],
                              { vi: `Loại hóa đơn lỗi! (+${vatRound.kpiReward} KPI)`, en: `Flagged invalid VAT! (+${vatRound.kpiReward} KPI)` },
                              { vi: 'Từ chối nhầm hóa đơn đúng!', en: 'Rejected valid invoice!' },
                              () => setVatRound(generateVatInvoiceRound())
                            )
                          }
                          className="game-btn-3d rounded-xl border border-rose-300 border-b-2 border-b-rose-400 bg-rose-50 py-2 text-xs font-black text-rose-700 hover:bg-rose-100"
                        >
                          ❌ {language === 'vi' ? 'Từ chối' : 'Reject'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            resolveOutcome(
                              vatRound.isValid,
                              vatRound.kpiReward,
                              vatRound.clue[language],
                              { vi: `Đóng dấu chuẩn! (+${vatRound.kpiReward} KPI)`, en: `Stamped valid VAT! (+${vatRound.kpiReward} KPI)` },
                              { vi: 'Đóng dấu nhầm hóa đơn sai!', en: 'Approved faulty invoice!' },
                              () => setVatRound(generateVatInvoiceRound())
                            )
                          }
                          className="game-btn-3d rounded-xl border-b-2 border-[#165934] bg-[#217346] py-2 text-xs font-black text-white hover:brightness-110"
                        >
                          ✅ {language === 'vi' ? 'Đóng dấu' : 'Stamp OK'}
                        </button>
                      </div>
                    </div>
                  ) : effectiveTab === 1 ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-black text-[#217346]">
                          {language === 'vi'
                            ? 'Chạm dòng lệch (Thực tế - Dự kiến ≠ Lệch):'
                            : 'Tap mismatched row (Actual - Plan != Diff):'}
                        </span>
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                          +{sheetPuzzle.kpiReward} KPI
                        </span>
                      </div>
                      <div className="overflow-x-auto rounded-xl border border-slate-300 bg-white shadow-xs">
                        <table className="w-full min-w-[290px] text-left text-[11px] sm:text-xs">
                          <thead className="border-b border-slate-300 bg-slate-100 text-[10px] font-black text-slate-600">
                            <tr>
                              <th className="border-r border-slate-200 px-2 py-1">
                                {language === 'vi' ? 'Mục' : 'Item'}
                              </th>
                              <th className="border-r border-slate-200 px-2 py-1 text-right">
                                {language === 'vi' ? 'Dự kiến' : 'Plan'}
                              </th>
                              <th className="border-r border-slate-200 px-2 py-1 text-right">
                                {language === 'vi' ? 'Thực tế' : 'Actual'}
                              </th>
                              <th className="px-2 py-1 text-right">
                                {language === 'vi' ? 'Lệch' : 'Diff'}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {sheetPuzzle.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                onClick={() => setSelectedRow(rIdx)}
                                className={`cursor-pointer ${
                                  selectedRow === rIdx
                                    ? 'bg-emerald-100 font-bold text-slate-950'
                                    : 'text-slate-800 hover:bg-slate-50'
                                }`}
                              >
                                <td className="border-r border-slate-200 px-2 py-1 font-bold">
                                  {row.label[language]}
                                </td>
                                <td className="border-r border-slate-200 px-2 py-1 text-right tabular-nums">
                                  {row.planned}
                                </td>
                                <td className="border-r border-slate-200 px-2 py-1 text-right tabular-nums">
                                  {row.actual}
                                </td>
                                <td className="px-2 py-1 text-right font-black text-amber-700 tabular-nums">
                                  {row.displayedDiff > 0
                                    ? `+${row.displayedDiff}`
                                    : row.displayedDiff}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {selectedRow !== null && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-extrabold text-slate-700">
                            {language === 'vi' ? 'Sửa thành:' : 'Fix diff:'}
                          </span>
                          {sheetPuzzle.options.map((opt, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => resolveExcel(opt.isCorrect)}
                              className="game-btn-3d rounded-xl border border-emerald-400 border-b-2 border-b-emerald-600 bg-emerald-500 px-3 py-1 text-xs font-black text-white hover:bg-emerald-400"
                            >
                              {opt.value > 0 ? `+${opt.value}` : opt.value}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs sm:p-3">
                        <CharacterAvatar
                          characterId={expenseRound.requesterId}
                          size={40}
                          variant="portrait"
                        />
                        <div className="min-w-0 flex-1 text-xs">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-black text-slate-900">
                              {CHARACTERS[expenseRound.requesterId].name[language]}
                            </span>
                            <span
                              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                                expenseRound.receiptAttached
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {expenseRound.receiptAttached
                                ? language === 'vi'
                                  ? 'Có hóa đơn'
                                  : 'Receipt OK'
                                : language === 'vi'
                                  ? 'Thiếu hóa đơn'
                                  : 'No Receipt'}
                            </span>
                          </div>
                          <div className="mt-0.5 font-extrabold text-amber-700">
                            {expenseRound.category[language]}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] font-bold">
                            <span className="text-emerald-700">
                              {language === 'vi' ? 'Xin chi:' : 'Ask:'}{' '}
                              {formatSalary(expenseRound.amountVnd, language)}
                            </span>
                            <span className="text-slate-500">
                              {language === 'vi' ? 'Trần:' : 'Cap:'}{' '}
                              {formatSalary(expenseRound.limitVnd, language)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            resolveOutcome(
                              !expenseRound.shouldApprove,
                              expenseRound.kpiReward,
                              expenseRound.clue[language],
                              { vi: `Chặn khoản sai quy chế! (+${expenseRound.kpiReward} KPI)`, en: `Blocked out-of-policy! (+${expenseRound.kpiReward} KPI)` },
                              { vi: 'Từ chối nhầm khoản hợp lệ!', en: 'Rejected valid claim!' },
                              () => setExpenseRound(generateExpenseVoucherRound())
                            )
                          }
                          className="game-btn-3d rounded-xl border border-rose-300 border-b-2 border-b-rose-400 bg-rose-50 py-2 text-xs font-black text-rose-700 hover:bg-rose-100"
                        >
                          ❌ {language === 'vi' ? 'Trả lại' : 'Reject'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            resolveOutcome(
                              expenseRound.shouldApprove,
                              expenseRound.kpiReward,
                              expenseRound.clue[language],
                              { vi: `Giải ngân đúng quy trình! (+${expenseRound.kpiReward} KPI)`, en: `Approved payout! (+${expenseRound.kpiReward} KPI)` },
                              { vi: 'Chi sai quy chế (thiếu HĐ / vượt trần)!', en: 'Invalid payout approved!' },
                              () => setExpenseRound(generateExpenseVoucherRound())
                            )
                          }
                          className="game-btn-3d rounded-xl border-b-2 border-[#165934] bg-[#217346] py-2 text-xs font-black text-white hover:brightness-110"
                        >
                          ✅ {language === 'vi' ? 'Giải ngân' : 'Approve'}
                        </button>
                      </div>
                    </div>
                  )
                ) : /* ================= 3. MARKETING INTERACTIVE MINI-GAMES ================= */
                effectiveTab === 0 ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-[#1877f2]">
                        {language === 'vi'
                          ? 'Gạt TẮT Ads lỗ (ROAS < 2.0x), giữ Ads lãi:'
                          : 'Pause losing ads (ROAS < 2.0x), keep winners ON:'}
                      </span>
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-black text-blue-800">
                        +{adsRound.kpiReward} KPI
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {adsRound.ads.map((ad) => (
                        <button
                          key={ad.id}
                          type="button"
                          onClick={() => toggleAdPaused(ad.id)}
                          className={`flex flex-col rounded-xl border p-2 text-left text-[11px] transition active:scale-95 ${
                            ad.paused
                              ? 'border-rose-300 bg-rose-50 text-slate-500'
                              : 'border-emerald-300 bg-white text-slate-900 shadow-xs'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-black">{ad.name}</span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.2 text-[9px] font-black ${
                                ad.paused
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-emerald-500 text-white'
                              }`}
                            >
                              {ad.paused
                                ? language === 'vi'
                                  ? 'TẮT'
                                  : 'OFF'
                                : language === 'vi'
                                  ? 'CHẠY'
                                  : 'ON'}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between font-mono text-[10px]">
                            <span className="text-slate-500">
                              {ad.platform} • {ad.spendLabel}
                            </span>
                            <span
                              className={`font-black ${
                                ad.roas >= 2.0 ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              {ad.roas}x
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleSubmitAds}
                      className="game-btn-3d w-full rounded-xl border-b-2 border-[#1256b0] bg-[#1877f2] py-2 text-xs font-black text-white hover:brightness-110"
                    >
                      ⚡ {language === 'vi' ? 'Áp Dụng Tối Ưu' : 'Apply Optimization'}
                    </button>
                  </div>
                ) : effectiveTab === 1 ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-[#1877f2]">
                        {language === 'vi'
                          ? '📣 Canh đỉnh sóng Viral (vùng vàng) để đăng bài!'
                          : '📣 Post right inside the golden viral peak!'}
                      </span>
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                        +22 KPI
                      </span>
                    </div>

                    <div className="relative h-9 overflow-hidden rounded-2xl border border-slate-300 bg-slate-900">
                      <div
                        className="absolute inset-y-0 bg-sky-500/30"
                        style={{ left: '26%', width: '48%' }}
                      />
                      <div
                        className="absolute inset-y-0 bg-amber-400/60"
                        style={{ left: '38%', width: '24%' }}
                      />
                      <div
                        className="absolute inset-y-0 w-2 -translate-x-1/2 rounded bg-white shadow-[0_0_12px_white]"
                        style={{ left: `${needlePos}%` }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleTrendDrop}
                      className="game-btn-3d flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-amber-500 py-2.5 text-xs font-black text-slate-950 shadow hover:bg-amber-400 sm:text-sm"
                    >
                      <Megaphone className="h-4 w-4" />
                      {language === 'vi' ? 'ĐĂNG BÀI BẮT TREND NGAY!' : 'DROP POST NOW!'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-rose-600">
                        {language === 'vi'
                          ? '🛡️ Chạm ẩn bình luận Spam / Lừa đảo (tránh khách thật!):'
                          : '🛡️ Tap Spam/Scam comments to hide (spare real buyers!):'}
                      </span>
                      <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700">
                        +{modRound.kpiReward} KPI
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {modRound.comments.map((cm) => (
                        <button
                          key={cm.id}
                          type="button"
                          disabled={cm.hidden}
                          onClick={() => handleTapComment(cm.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition ${
                            cm.hidden
                              ? 'border-slate-200 bg-slate-100 text-slate-400 line-through opacity-55'
                              : 'border-slate-200 bg-white text-slate-900 hover:border-rose-300 hover:bg-rose-50/40'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-black text-slate-700">@{cm.author}: </span>
                            <span className="font-medium">{cm.text[language]}</span>
                          </div>
                          <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-black text-slate-600">
                            {cm.hidden
                              ? language === 'vi'
                                ? 'Đã ẩn'
                                : 'Hidden'
                              : language === 'vi'
                                ? 'Ẩn'
                                : 'Hide'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* OS Bottom Bar + Skills (Desktop only) */}
              {!isCompact && (
                <div
                  className={`flex items-center justify-between gap-2 border-t px-3 py-1.5 ${
                    effectiveTab !== 'chill' && profession === 'engineering'
                      ? 'border-[#0062a3] bg-[#007acc] text-white'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <span className="hidden text-[11px] font-bold sm:inline">
                    {effectiveTab !== 'chill' && profession === 'engineering'
                      ? '⎇ main • TypeScript • [Tab] Hide • [F] 3D'
                      : language === 'vi'
                        ? 'Thao tác nghiệp vụ thực tế • [Tab] Che màn hình • [F] Đi dạo 3D'
                        : 'Interactive role tools • [Tab] Hide screen • [F] Walk 3D'}
                  </span>
                  <div className="flex flex-1 items-center justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={sim.skills.espresso <= 0}
                      onClick={onSkillEspresso}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-1 text-[11px] font-black text-amber-900 hover:bg-amber-200 disabled:opacity-45"
                    >
                      <Coffee className="h-3 w-3" />
                      [1] {sim.skills.espresso}
                    </button>
                    <button
                      type="button"
                      disabled={sim.skills.fakeExcel <= 0}
                      onClick={onSkillFakeExcel}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-sky-300 bg-sky-100 px-2.5 py-1 text-[11px] font-black text-sky-900 hover:bg-sky-200 disabled:opacity-45"
                    >
                      <EyeOff className="h-3 w-3" />
                      [2] {sim.skills.fakeExcel}
                    </button>
                    <button
                      type="button"
                      disabled={sim.skills.teamBackup <= 0}
                      onClick={onSkillTeamBackup}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-900 hover:bg-emerald-200 disabled:opacity-45"
                    >
                      <Sparkles className="h-3 w-3" />
                      [3] {sim.skills.teamBackup}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Aluminum Monitor Bottom Chin (Desktop only) */}
            {!isCompact && (
              <div className="flex items-center justify-center bg-gradient-to-b from-zinc-300 to-zinc-400 py-1">
                <span className="h-1 w-8 rounded-full bg-zinc-500/70" />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
