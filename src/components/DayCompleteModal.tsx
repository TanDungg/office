import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Home,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { formatSalary, getNextRank, getRankById } from '../engine/ranks';
import { DEFAULT_AVATAR_CONFIG } from '../engine/storage';
import { Language, PlayerAvatarConfig } from '../engine/types';
import { negotiateRaise, RaiseResult, RaiseStrategy } from '../game3d/careerSystem';
import { OfficeSimState } from '../game3d/types';
import { getStrings } from '../i18n/uiStrings';
import { PlayerAvatar } from './PlayerAvatar';

interface DayCompleteModalProps {
  sim: OfficeSimState;
  language: Language;
  avatarConfig?: PlayerAvatarConfig;
  promotedToTitle: string | null;
  onNegotiateRaise: (strategy: RaiseStrategy, result: RaiseResult) => void;
  onOpenShop: () => void;
  onNextDay: () => void;
  onSaveAndHome: () => void;
}

const GRADE_STYLE: Record<string, string> = {
  S: 'border-amber-300 bg-amber-400/20 text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.3)]',
  A: 'border-emerald-400 bg-emerald-500/20 text-emerald-300',
  B: 'border-sky-400 bg-sky-500/20 text-sky-300',
  C: 'border-orange-400 bg-orange-500/20 text-orange-300',
  F: 'border-rose-400 bg-rose-500/20 text-rose-300',
};

export function DayCompleteModal({
  sim,
  language,
  avatarConfig = DEFAULT_AVATAR_CONFIG,
  promotedToTitle,
  onNegotiateRaise,
  onOpenShop,
  onNextDay,
  onSaveAndHome,
}: DayCompleteModalProps) {
  const t = getStrings(language);
  const evaluation = sim.lastEvaluation;
  const rank = getRankById(sim.rankId);
  const nextRank = getNextRank(sim.rankId);
  const [raiseResult, setRaiseResult] = useState<RaiseResult | null>(null);

  const handleDeal = (strategy: RaiseStrategy) => {
    if (!evaluation || sim.raiseNegotiatedThisDay || raiseResult) return;
    const res = negotiateRaise(strategy, evaluation.grade);
    setRaiseResult(res);
    onNegotiateRaise(strategy, res);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="no-scrollbar max-h-[90vh] w-full max-w-[420px] overflow-y-auto rounded-3xl border border-emerald-400/40 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-5 shadow-2xl">
        {/* Top Row: Player Happy Avatar + Day Badge + Grade Stamp */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <PlayerAvatar
              config={avatarConfig}
              mood="happy"
              size={54}
              className="ring-2 ring-emerald-400/40"
            />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.dayLabel} {sim.day}
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-white">
                {t.dayComplete.title}
              </h2>
            </div>
          </div>

          {evaluation && (
            <div
              className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border-2 ${
                GRADE_STYLE[evaluation.grade]
              }`}
            >
              <span className="text-[9px] font-bold uppercase opacity-80">
                {t.dayComplete.gradeLabel}
              </span>
              <span className="text-2xl font-black leading-none">{evaluation.grade}</span>
            </div>
          )}
        </div>

        {/* Promotion Celebration */}
        {promotedToTitle && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-amber-400/50 bg-amber-500/20 px-3 py-2.5 text-xs font-extrabold text-amber-200">
            <Award className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              {t.promotionBanner} {promotedToTitle} ({formatSalary(rank.baseSalaryVnd, language)})
            </span>
          </div>
        )}

        {/* HR Warning / PIP Status */}
        {evaluation && evaluation.warningDelta !== 0 && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold ${
              evaluation.warningDelta > 0
                ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
            }`}
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {evaluation.warningDelta > 0
                ? `${t.dayComplete.warningAdded} (${sim.warnings}/3${sim.warnings === 2 ? ' • PIP!' : ''})`
                : `${t.dayComplete.warningCleared} (${sim.warnings}/3)`}
            </span>
          </div>
        )}

        {/* Payslip Card */}
        {evaluation && (
          <div className="mt-3.5 rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-slate-200">
              <span className="flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-amber-400" />
                {t.dayComplete.payslipTitle}
              </span>
              <span className="text-emerald-300">
                +{formatSalary(evaluation.netPayVnd, language)}
              </span>
            </div>

            <div className="space-y-1 text-[11px] text-slate-400">
              <div className="flex justify-between">
                <span>{t.dayComplete.basePay}</span>
                <span className="text-slate-200">
                  {formatSalary(evaluation.basePayVnd, language)}
                </span>
              </div>
              {evaluation.bonusPayVnd > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>{t.dayComplete.kpiBonus}</span>
                  <span>+{formatSalary(evaluation.bonusPayVnd, language)}</span>
                </div>
              )}
              {evaluation.penaltyVnd > 0 && (
                <div className="flex justify-between text-rose-300">
                  <span>{t.dayComplete.kpiPenalty}</span>
                  <span>-{formatSalary(evaluation.penaltyVnd, language)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-800 pt-1 font-bold text-slate-200">
                <span>{t.career.walletLabel}</span>
                <span className="text-amber-300">{formatSalary(sim.wallet, language)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Career XP & Shift Metrics */}
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-slate-800 bg-slate-950/75 p-2.5 text-center">
          <div>
            <div className="text-[10px] text-slate-400">{t.dayComplete.kpiReached}</div>
            <div className="text-sm font-extrabold text-sky-300">
              {Math.floor(sim.kpiCurrent)}/{sim.kpiTarget}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">XP</div>
            <div className="text-sm font-extrabold text-indigo-300">
              +{evaluation?.xpGained ?? 0} ({sim.careerXp}
              {nextRank ? `/${nextRank.requiredXp}` : ''})
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">{t.dayComplete.totalScore}</div>
            <div className="text-sm font-extrabold text-amber-300">{sim.score}</div>
          </div>
        </div>

        {/* Raise Negotiation Panel */}
        {evaluation?.raiseEligible && !sim.raiseNegotiatedThisDay && !raiseResult && (
          <div className="mt-3.5 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
              <Sparkles className="h-4 w-4" />
              {t.dayComplete.raiseTitle}
            </div>
            <p className="mb-2.5 text-[11px] text-slate-200">{t.dayComplete.raiseSub}</p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => handleDeal('safe')}
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-2 py-2 text-[10px] font-extrabold text-emerald-200 hover:bg-emerald-500/30"
              >
                {t.dayComplete.raiseSafe}
              </button>
              <button
                type="button"
                onClick={() => handleDeal('bold')}
                className="rounded-xl border border-amber-400/40 bg-amber-500/20 px-2 py-2 text-[10px] font-extrabold text-amber-200 hover:bg-amber-500/30"
              >
                {t.dayComplete.raiseBold}
              </button>
              <button
                type="button"
                onClick={() => handleDeal('wellness')}
                className="rounded-xl border border-sky-400/40 bg-sky-500/20 px-2 py-2 text-[10px] font-extrabold text-sky-200 hover:bg-sky-500/30"
              >
                {t.dayComplete.raiseWellness}
              </button>
            </div>
          </div>
        )}

        {raiseResult && (
          <div
            className={`mt-3 rounded-2xl border p-3 text-xs font-semibold ${
              raiseResult.success
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
            }`}
          >
            {raiseResult.message[language]}
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onNextDay}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-indigo-500 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
          >
            {t.dayComplete.nextDayBtn} ({t.dayLabel} {sim.day + 1})
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenShop}
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-amber-500/35 bg-amber-500/15 py-2.5 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {t.career.tabShop}
            </button>
            <button
              type="button"
              onClick={onSaveAndHome}
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Home className="h-3.5 w-3.5" />
              {t.dayComplete.backHomeBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
