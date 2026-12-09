import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Coins,
  Lock,
  ShoppingBag,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatSalary, getNextRank, getRankById, getRankIndex, RANKS } from '../engine/ranks';
import { Language } from '../engine/types';
import {
  calculateCurrentSalaryVnd,
  UPGRADE_DEFS,
} from '../game3d/careerSystem';
import { UpgradeId, UpgradesState } from '../game3d/types';
import { getStrings } from '../i18n/uiStrings';

interface CareerModalProps {
  rankId: string;
  careerXp: number;
  raisePercent: number;
  wallet: number;
  warnings: number;
  upgrades: UpgradesState;
  language: Language;
  initialTab?: 'ladder' | 'rules' | 'shop';
  onBuyUpgrade: (id: UpgradeId) => void;
  onClose: () => void;
}

export function CareerModal({
  rankId,
  careerXp,
  raisePercent,
  wallet,
  warnings,
  upgrades,
  language,
  initialTab = 'ladder',
  onBuyUpgrade,
  onClose,
}: CareerModalProps) {
  const t = getStrings(language);
  const [tab, setTab] = useState<'ladder' | 'rules' | 'shop'>(initialTab);
  const currentRank = getRankById(rankId);
  const currentRankIdx = getRankIndex(rankId);
  const nextRank = getNextRank(rankId);
  const monthlySalary = calculateCurrentSalaryVnd(rankId, raisePercent);

  const xpFloor = currentRank.requiredXp;
  const xpCeil = nextRank ? nextRank.requiredXp : currentRank.requiredXp + 1;
  const xpProgress = nextRank
    ? Math.min(100, Math.max(0, Math.round(((careerXp - xpFloor) / (xpCeil - xpFloor)) * 100)))
    : 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[88vh] w-full max-w-[440px] flex-col overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              {t.career.modalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{t.career.modalSub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary Banner */}
        <div className="border-b border-slate-800 bg-gradient-to-r from-slate-950 via-indigo-950/50 to-emerald-950/40 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className={`rounded-lg border px-2 py-0.5 text-xs font-extrabold ${currentRank.badgeColor}`}>
                  {currentRank.title[language]}
                </span>
                {raisePercent > 0 && (
                  <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-300">
                    +{raisePercent}%
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs font-bold text-slate-300">
                {t.career.monthlySalary}:{' '}
                <span className="text-amber-300">{formatSalary(monthlySalary, language)}</span>
              </div>
            </div>

            <div className="text-right">
              <div className="flex items-center justify-end gap-1 text-xs font-extrabold text-emerald-300">
                <Coins className="h-3.5 w-3.5" />
                {formatSalary(wallet, language)}
              </div>
              <div className="mt-0.5 text-[10px] font-semibold text-slate-400">
                {t.career.walletLabel}
              </div>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="mt-2.5">
            <div className="mb-1 flex justify-between text-[10px] font-bold text-slate-300">
              <span>XP: {careerXp}</span>
              <span>
                {nextRank
                  ? `${t.career.nextRank}: ${nextRank.title[language]} (${nextRank.requiredXp} XP)`
                  : t.career.maxRankReached}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-indigo-400 to-emerald-400 transition-all"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950/60 p-1.5">
          <button
            type="button"
            onClick={() => setTab('ladder')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              tab === 'ladder' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.career.tabLadder}
          </button>
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              tab === 'rules' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.career.tabRules}
          </button>
          <button
            type="button"
            onClick={() => setTab('shop')}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold transition ${
              tab === 'shop' ? 'bg-slate-800 text-amber-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {t.career.tabShop}
          </button>
        </div>

        {/* Body */}
        <div className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto p-4">
          {tab === 'ladder' &&
            RANKS.map((rank, idx) => {
              const isCurrent = idx === currentRankIdx;
              const isUnlocked = idx <= currentRankIdx;
              return (
                <div
                  key={rank.id}
                  className={`rounded-2xl border p-3 transition ${
                    isCurrent
                      ? 'border-indigo-400/70 bg-indigo-500/15'
                      : isUnlocked
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-slate-800 bg-slate-950/70 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {isUnlocked ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                      <span className="text-sm font-extrabold text-white">
                        {rank.title[language]}
                      </span>
                      {isCurrent && (
                        <span className="rounded bg-indigo-500 px-1.5 py-0.2 text-[9px] font-extrabold text-white">
                          {t.career.currentBadge}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-extrabold text-amber-300">
                      {formatSalary(rank.baseSalaryVnd, language)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300">
                    <span>{rank.perk[language]}</span>
                    <span className="shrink-0 font-bold text-slate-400">{rank.requiredXp} XP</span>
                  </div>
                </div>
              );
            })}

          {tab === 'rules' && (
            <div className="space-y-3">
              {/* 3-Strike HR Warning Meter */}
              <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                    <ShieldAlert className="h-4 w-4 text-rose-400" />
                    {t.career.warningMeterTitle}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                      warnings === 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : warnings === 1
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-rose-500/25 text-rose-300'
                    }`}
                  >
                    {warnings}/3 {warnings === 2 ? '• PIP!' : ''}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((strike) => (
                    <div
                      key={strike}
                      className={`h-2.5 rounded-full ${
                        warnings >= strike
                          ? strike === 3
                            ? 'bg-rose-500'
                            : 'bg-amber-400'
                          : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-400">{t.career.warningMeterDesc}</p>
              </div>

              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-emerald-300">
                  <Award className="h-4 w-4" />
                  {t.career.rulePromoteTitle}
                </div>
                <p className="text-xs leading-relaxed text-slate-200">{t.career.rulePromoteDesc}</p>
              </div>

              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                  <Coins className="h-4 w-4" />
                  {t.career.ruleRaiseTitle}
                </div>
                <p className="text-xs leading-relaxed text-slate-200">{t.career.ruleRaiseDesc}</p>
              </div>

              <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 p-3.5">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-rose-300">
                  <AlertTriangle className="h-4 w-4" />
                  {t.career.ruleFireTitle}
                </div>
                <p className="text-xs leading-relaxed text-slate-200">{t.career.ruleFireDesc}</p>
              </div>
            </div>
          )}

          {tab === 'shop' && (
            <div className="space-y-2.5">
              {UPGRADE_DEFS.map((item) => {
                const lvl = upgrades[item.id] ?? 0;
                const isMax = lvl >= item.maxLevel;
                const nextCost = isMax ? 0 : item.costs[lvl];
                const canAfford = !isMax && wallet >= nextCost;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-white">
                            {item.name[language]}
                          </span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                            Lv.{lvl}/{item.maxLevel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-300">
                          {item.effectSummary[language]}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyUpgrade(item.id)}
                        className={`shrink-0 rounded-xl px-3 py-2 text-xs font-extrabold transition active:scale-95 ${
                          isMax
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : canAfford
                              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                              : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {isMax ? 'MAX' : formatSalary(nextCost, language)}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-slate-800 p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-slate-800 py-2.5 text-sm font-bold text-white hover:bg-slate-700"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
