import { useState } from 'react';
import {
  AlarmClock,
  Award,
  BedDouble,
  BookOpen,
  Briefcase,
  Bus,
  Check,
  Clock,
  Coffee,
  DoorOpen,
  Handshake,
  Moon,
  Navigation,
  ShoppingBag,
  Sparkles,
  Tv,
  Utensils,
} from 'lucide-react';
import { formatSalary, getRankById } from '../engine/ranks';
import { Language } from '../engine/types';
import { negotiateRaise, RaiseResult, RaiseStrategy } from '../game3d/careerSystem';
import { OfficeSimState } from '../game3d/types';
import { getActionsForPhase, isActionBlockedByGroup } from '../lifeSim/lifeEngine';
import { LifeActionDef, LifeState } from '../lifeSim/types';
import { LiveSessionState } from '../live/liveEngine';
import { LiveCommunityFooter } from './TikTokLiveOverlay';

interface LifePhaseOverlayProps {
  sim: OfficeSimState;
  life: LifeState;
  language: Language;
  liveMode?: boolean;
  compactMode?: boolean;
  liveSession?: LiveSessionState;
  promotedToTitle?: string | null;
  onPerformAction: (actionId: string) => void;
  onOvertimeDecision: (stayOvertime: boolean) => void;
  onNegotiateRaise: (strategy: RaiseStrategy, result: RaiseResult) => void;
  onOpenShop: () => void;
}

const COMPACT_ACTION_LABELS: Record<string, { vi: string; en: string }> = {
  wake_up: { vi: 'Thức dậy', en: 'Wake Up' },
  snooze_15m: { vi: 'Ngủ +15p', en: 'Snooze' },
  brush_wash: { vi: 'Rửa mặt', en: 'Wash Up' },
  shower_dress: { vi: 'Tắm gội', en: 'Shower' },
  cook_noodles: { vi: 'Úp mì', en: 'Noodles' },
  leave_home: { vi: 'Ra khỏi nhà', en: 'Step Out' },
  buy_banh_mi: { vi: 'Bánh mì', en: 'Bánh Mì' },
  buy_pho: { vi: 'Phở bò', en: 'Phở' },
  buy_street_coffee: { vi: 'Cà phê', en: 'Coffee' },
  buy_specialty_coffee: { vi: 'Bạc xỉu', en: 'Latte' },
  commute_bus: { vi: 'Xe buýt', en: 'Bus' },
  commute_motorbike: { vi: 'Xe máy', en: 'Scooter' },
  commute_grab: { vi: 'Đặt Grab', en: 'GrabBike' },
  eat_lunchbox: { vi: 'Cơm hộp', en: 'Lunchbox' },
  eat_com_tam: { vi: 'Cơm tấm', en: 'Cơm Tấm' },
  eat_team_hotpot: { vi: 'Lẩu team', en: 'Hotpot' },
  power_nap: { vi: 'Ngủ trưa', en: 'Power Nap' },
  boba_chat: { vi: 'Trà sữa', en: 'Boba' },
  work_thru_lunch: { vi: 'Làm trưa', en: 'Work' },
  start_afternoon: { vi: 'Vào ca chiều', en: 'Afternoon' },
  dinner_cook: { vi: 'Nấu ăn', en: 'Cook' },
  dinner_out: { vi: 'Ăn ngoài', en: 'Dine Out' },
  prep_lunchbox: { vi: 'Nấu cơm mai', en: 'Meal Prep' },
  evening_shower: { vi: 'Tắm tối', en: 'Shower' },
  self_study: { vi: 'Tự học', en: 'Study' },
  evening_relax: { vi: 'Chơi game', en: 'Chill' },
  sleep_next_day: { vi: 'Đi ngủ', en: 'Sleep' },
};

function getCompactActionLabel(act: LifeActionDef, language: Language): string {
  const mapped = COMPACT_ACTION_LABELS[act.id];
  if (mapped) return mapped[language];
  return act.title[language].split(' ').slice(0, 2).join(' ');
}

function getCompactBadge(act: LifeActionDef): string {
  if (act.costVnd > 0) return `-${Math.round(act.costVnd / 1000)}k`;
  if (act.durationMin > 0) return `+${act.durationMin}p`;
  return '';
}

function getActionBadgeStyle(icon: LifeActionDef['icon']): string {
  switch (icon) {
    case 'alarm':
      return 'bg-amber-100 text-amber-600';
    case 'brush':
    case 'shower':
      return 'bg-sky-100 text-sky-600';
    case 'food':
    case 'lunchbox':
      return 'bg-orange-100 text-orange-600';
    case 'coffee':
    case 'boba':
      return 'bg-amber-100 text-amber-700';
    case 'bus':
    case 'bike':
    case 'grab':
      return 'bg-emerald-100 text-emerald-700';
    case 'nap':
    case 'sleep':
      return 'bg-indigo-100 text-indigo-600';
    case 'book':
      return 'bg-teal-100 text-teal-700';
    case 'tv':
      return 'bg-violet-100 text-violet-600';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

function ActionIcon({ icon }: { icon: LifeActionDef['icon'] }) {
  switch (icon) {
    case 'alarm':
      return <AlarmClock className="h-4 w-4" />;
    case 'brush':
    case 'shower':
      return <Sparkles className="h-4 w-4" />;
    case 'food':
    case 'lunchbox':
      return <Utensils className="h-4 w-4" />;
    case 'coffee':
    case 'boba':
      return <Coffee className="h-4 w-4" />;
    case 'bus':
      return <Bus className="h-4 w-4" />;
    case 'bike':
    case 'grab':
      return <Navigation className="h-4 w-4" />;
    case 'nap':
      return <BedDouble className="h-4 w-4" />;
    case 'work':
      return <Briefcase className="h-4 w-4" />;
    case 'book':
      return <BookOpen className="h-4 w-4" />;
    case 'tv':
      return <Tv className="h-4 w-4" />;
    case 'sleep':
      return <Moon className="h-4 w-4" />;
    case 'door':
      return <DoorOpen className="h-4 w-4" />;
  }
}

export function LifePhaseOverlay({
  sim,
  life,
  language,
  liveMode = false,
  compactMode = false,
  liveSession,
  promotedToTitle,
  onPerformAction,
  onOvertimeDecision,
  onNegotiateRaise,
  onOpenShop,
}: LifePhaseOverlayProps) {
  const [raiseResult, setRaiseResult] = useState<RaiseResult | null>(null);
  const isNight = life.dayMinutes >= 1110 || life.dayMinutes < 360;
  const isCompact = compactMode || liveMode;

  // 17:30 HR Clock-Out / Overtime Punch Card
  if (life.overtimePromptOpen) {
    return (
      <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
        <div className="w-full max-w-[380px] rounded-[28px] border-2 border-white bg-white/95 p-5 text-slate-900 shadow-2xl">
          <div className="flex items-center justify-between text-xs font-black text-amber-600 uppercase">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              17:30 • CHẤM CÔNG RA VỀ
            </span>
            <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-sky-800">
              KPI {Math.round(sim.kpiCurrent)}/{sim.kpiTarget}
            </span>
          </div>
          <h2 className="mt-2 text-lg font-black text-slate-900">
            {language === 'vi' ? 'Về nhà hay Tăng ca (OT)?' : 'Clock Out or Overtime?'}
          </h2>
          <div className="mt-4 grid gap-2.5">
            <button
              type="button"
              onClick={() => onOvertimeDecision(true)}
              className="game-btn-3d flex items-center justify-between rounded-2xl border border-amber-300 border-b-4 border-b-amber-400 bg-amber-50 px-4 py-3 text-left hover:bg-amber-100"
            >
              <span className="text-xs font-extrabold text-amber-900">
                💼 {language === 'vi' ? 'Ở lại OT (→ 19:00)' : 'Stay OT (→ 19:00)'}
              </span>
              <span className="rounded-lg bg-amber-500 px-2 py-0.5 text-[11px] font-black text-white">
                +200k₫
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOvertimeDecision(false)}
              className="game-btn-3d flex items-center justify-between rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-3 text-left text-white hover:bg-emerald-400"
            >
              <span className="text-xs font-black">
                🏠 {language === 'vi' ? 'Tan làm về nhà' : 'Go Home Now'}
              </span>
              <span className="rounded-lg bg-white/20 px-2 py-0.5 text-[11px] font-black">
                {language === 'vi' ? 'Nhận lương' : 'Payslip'}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const actions = getActionsForPhase(life.phase, life);
  const doneBucket =
    life.phase === 'morning_home'
      ? life.morningDone
      : life.phase === 'commute_street'
        ? life.commuteDone
        : life.phase === 'lunch_break'
          ? life.lunchDone
          : life.eveningDone;

  const transitionAction = actions.find((a) => a.category === 'transition');
  const normalActions = actions.filter((a) => a.category !== 'transition');
  const ev = sim.lastEvaluation;
  const rank = getRankById(sim.rankId);

  const handleRaise = (strategy: RaiseStrategy) => {
    if (!ev || sim.raiseNegotiatedThisDay || raiseResult) return;
    const res = negotiateRaise(strategy, ev.grade);
    setRaiseResult(res);
    onNegotiateRaise(strategy, res);
  };

  // While morning alarm is active in bed, MorningAlarmWidget owns wake/snooze controls cleanly
  if (life.phase === 'morning_home' && life.actor.pose === 'sleep' && !life.activeAction) {
    if (!liveMode || !liveSession) return null;
    return (
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center safe-bottom ${
          isCompact ? 'px-2 pb-1.5' : 'px-2 pb-2 sm:px-4 sm:pb-3'
        }`}
      >
        <div className="w-full max-w-[840px]">
          <LiveCommunityFooter session={liveSession} language={language} />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center safe-bottom ${
        isCompact ? 'px-2 pb-1.5' : 'px-2 pb-2 sm:px-4 sm:pb-3'
      }`}
    >
      {liveMode && liveSession && (
        <div className="mb-1.5 w-full max-w-[840px]">
          <LiveCommunityFooter session={liveSession} language={language} />
        </div>
      )}

      {/* Transient Feedback Pill */}
      {life.lastActionFeedback && !life.activeAction && (
        <div
          className={`mb-1.5 rounded-full border px-3.5 py-1 text-[11px] font-extrabold shadow-lg backdrop-blur-md ${
            life.lastActionFeedback.tone === 'good'
              ? 'border-emerald-200 bg-emerald-500 text-white'
              : life.lastActionFeedback.tone === 'warn'
                ? 'border-amber-200 bg-amber-500 text-slate-950'
                : 'border-rose-200 bg-rose-500 text-white'
          }`}
        >
          {life.lastActionFeedback.text[language]}
        </div>
      )}

      {/* Tactile Daylight Porcelain / Cozy Night Dock */}
      <div
        className={`pointer-events-auto flex w-full max-w-[840px] flex-col gap-2 border shadow-[0_14px_40px_rgba(15,23,42,0.2)] backdrop-blur-lg ${
          isCompact ? 'rounded-2xl p-2' : 'rounded-[28px] p-2.5 sm:p-3'
        } ${
          isNight
            ? 'border-slate-700/80 bg-slate-900/82 text-white'
            : 'border-white/85 bg-white/82 text-slate-900'
        }`}
      >
        {/* Real Vietnamese Paper Payslip Strip */}
        {life.phase === 'evening_home' && ev && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/95 px-2.5 py-1.5 text-slate-900 sm:px-3 sm:py-2">
            <div className="flex items-center gap-2 text-[11px] sm:text-xs">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-xs font-black text-slate-950 shadow-sm">
                {ev.grade}
              </span>
              <div className="min-w-0">
                <div className="text-[9px] font-black tracking-wider text-emerald-700 uppercase">
                  {language === 'vi' ? 'PHIẾU LƯƠNG HÔM NAY' : "TODAY'S PAYSLIP"}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-black text-emerald-700">
                    +{formatSalary(ev.netPayVnd + (life.didOvertimeToday ? 200_000 : 0), language)}
                  </span>
                  <span className="text-[10px] font-bold text-slate-600 sm:text-[11px]">
                    • +{ev.xpGained} XP • {rank.title[language]}
                  </span>
                </div>
              </div>
              {promotedToTitle && (
                <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800">
                  <Award className="h-3 w-3" /> {promotedToTitle}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {ev.raiseEligible && !sim.raiseNegotiatedThisDay && !raiseResult && (
                <>
                  <button
                    type="button"
                    onClick={() => handleRaise('safe')}
                    className="game-btn-3d inline-flex items-center gap-1 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-2.5 py-1 text-[10px] font-black text-white hover:bg-emerald-400"
                  >
                    <Handshake className="h-3 w-3" /> +8%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRaise('bold')}
                    className="game-btn-3d rounded-xl border-b-2 border-amber-700 bg-amber-500 px-2.5 py-1 text-[10px] font-black text-white hover:bg-amber-400"
                  >
                    +18%
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onOpenShop}
                className="game-btn-3d inline-flex items-center gap-1 rounded-xl border-b-2 border-indigo-700 bg-indigo-500 px-2.5 py-1 text-[11px] font-black text-white hover:bg-indigo-400"
              >
                <ShoppingBag className="h-3 w-3" />
                Shop
              </button>
            </div>
          </div>
        )}

        {/* Active Progress Bar OR Tactile Card Deck */}
        {life.activeAction ? (
          <div className="flex items-center gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-4 py-3 text-slate-900">
            <span className="text-xs font-extrabold text-indigo-900">
              {life.activeAction.stage === 'walking'
                ? language === 'vi'
                  ? `🚶 Đang đi tới: ${life.activeAction.label.vi}`
                  : `🚶 Walking: ${life.activeAction.label.en}`
                : `⚡ ${life.activeAction.label[language]}`}
            </span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-indigo-200/70">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-75"
                style={{
                  width: `${
                    life.activeAction.stage === 'walking'
                      ? 12
                      : Math.min(
                          100,
                          Math.round(
                            (life.activeAction.elapsedSec /
                              Math.max(0.1, life.activeAction.durationSec)) *
                              100
                          )
                        )
                  }%`,
                }}
              />
            </div>
          </div>
        ) : isCompact ? (
          <div className="flex flex-col gap-1.5">
            <div className="no-scrollbar flex items-stretch gap-1.5 overflow-x-auto pb-0.5">
              {normalActions.map((act) => {
                const isDone = act.oncePerPhase && doneBucket.includes(act.id);
                const blockedByGroup = !isDone && isActionBlockedByGroup(life, act);
                const missingLunchbox = Boolean(act.requiresBroughtLunch && !life.broughtLunch);
                const cantAfford = act.costVnd > sim.wallet;
                const disabled = isDone || blockedByGroup || missingLunchbox || cantAfford;
                const badge = getCompactBadge(act);

                return (
                  <button
                    key={act.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onPerformAction(act.id)}
                    className={`game-btn-3d flex w-[78px] shrink-0 flex-col items-center justify-center rounded-2xl border px-1.5 py-1.5 text-center ${
                      isDone
                        ? isNight
                          ? 'border-emerald-700/60 bg-emerald-950/50 text-emerald-200 opacity-60'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800 opacity-70'
                        : disabled
                          ? isNight
                            ? 'border-slate-800 bg-slate-800/50 text-slate-400 opacity-45'
                            : 'border-stone-200 bg-stone-100 text-slate-400 opacity-50'
                          : isNight
                            ? 'border-slate-700 border-b-[3px] border-b-slate-950 bg-slate-800 text-white hover:border-indigo-400'
                            : 'border-stone-200 border-b-[3px] border-b-stone-300 bg-white text-slate-900 hover:border-sky-300'
                    }`}
                  >
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-xl ${
                        isDone ? 'bg-emerald-500 text-white' : getActionBadgeStyle(act.icon)
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : <ActionIcon icon={act.icon} />}
                    </div>
                    <div className="mt-1 w-full truncate text-[10px] font-black leading-tight">
                      {getCompactActionLabel(act, language)}
                    </div>
                    <div
                      className={`text-[8.5px] font-bold ${
                        isNight ? 'text-sky-300' : 'text-sky-700'
                      }`}
                    >
                      {isDone ? '✓' : blockedByGroup ? '—' : badge || '•'}
                    </div>
                  </button>
                );
              })}
            </div>

            {transitionAction && (
              <button
                type="button"
                onClick={() => onPerformAction(transitionAction.id)}
                className="game-btn-3d flex w-full items-center justify-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-r from-emerald-500 to-teal-500 py-1.5 text-[11px] font-black text-white shadow-md hover:brightness-105"
              >
                <ActionIcon icon={transitionAction.icon} />
                <span>{transitionAction.title[language]}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {normalActions.map((act) => {
              const isDone = act.oncePerPhase && doneBucket.includes(act.id);
              const blockedByGroup = !isDone && isActionBlockedByGroup(life, act);
              const missingLunchbox = Boolean(act.requiresBroughtLunch && !life.broughtLunch);
              const cantAfford = act.costVnd > sim.wallet;
              const disabled = isDone || blockedByGroup || missingLunchbox || cantAfford;
              const isWakeAction = act.id === 'wake_up';

              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onPerformAction(act.id)}
                  className={`game-btn-3d flex items-center gap-2 rounded-2xl border px-2.5 py-2 text-left ${
                    isWakeAction
                      ? 'animate-pulse border-amber-400 border-b-[3px] border-b-amber-600 bg-amber-400 text-slate-950'
                      : isDone
                        ? isNight
                          ? 'border-emerald-700/60 bg-emerald-950/50 text-emerald-200 opacity-60'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800 opacity-70'
                        : disabled
                          ? isNight
                            ? 'border-slate-800 bg-slate-800/50 text-slate-400 opacity-45'
                            : 'border-stone-200 bg-stone-100 text-slate-400 opacity-50'
                          : isNight
                            ? 'border-slate-700 border-b-[3px] border-b-slate-950 bg-slate-800 text-white hover:border-indigo-400'
                            : 'border-stone-200 border-b-[3px] border-b-stone-300 bg-white text-slate-900 hover:border-sky-300 hover:bg-sky-50/40'
                  }`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                      isDone ? 'bg-emerald-500 text-white' : getActionBadgeStyle(act.icon)
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : <ActionIcon icon={act.icon} />}
                  </div>
                  <div className="leading-tight">
                    <div className="text-[11px] font-extrabold">{act.title[language]}</div>
                    <div
                      className={`text-[9px] font-bold ${
                        isNight ? 'text-sky-300' : 'text-sky-700'
                      }`}
                    >
                      {isDone
                        ? '✓'
                        : blockedByGroup
                          ? language === 'vi'
                            ? 'Đã xong'
                            : 'Done'
                          : act.effectsSummary[language]}
                    </div>
                  </div>
                </button>
              );
            })}

            {transitionAction && (
              <button
                type="button"
                onClick={() => onPerformAction(transitionAction.id)}
                className="game-btn-3d ml-auto inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-xs font-black text-white shadow-md hover:brightness-105"
              >
                <ActionIcon icon={transitionAction.icon} />
                <span>{transitionAction.title[language]}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
