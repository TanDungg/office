import { useState } from 'react';
import {
  Award,
  BatteryCharging,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Coffee,
  CreditCard,
  Grid2X2,
  HelpCircle,
  ShoppingBag,
  Signal,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatSalary, getNextRank, getRankById } from '../engine/ranks';
import { Language } from '../engine/types';
import { calculateCurrentSalaryVnd, UPGRADE_DEFS } from '../game3d/careerSystem';
import { OfficeSimState, UpgradeId } from '../game3d/types';
import { formatClock, PROFESSION_META } from '../lifeSim/lifeEngine';
import { DayPhase, LifeState } from '../lifeSim/types';

interface PhoneDrawerProps {
  sim: OfficeSimState;
  life: LifeState;
  language: Language;
  unlockedEndingsCount: number;
  onBuyUpgrade: (id: UpgradeId) => void;
  onOpenProfile: () => void;
  onOpenRoster: () => void;
  onOpenLeaderboard: () => void;
  onOpenEndings: () => void;
  onOpenCareer: () => void;
  onOpenHelp: () => void;
  onClose: () => void;
}

type PhoneTab = 'schedule' | 'bank' | 'shop' | 'apps';

const SCHEDULE_STEPS: Array<{
  phase: DayPhase;
  time: string;
  barColor: string;
  label: { vi: string; en: string };
  place: { vi: string; en: string };
}> = [
  {
    phase: 'morning_home',
    time: '06:30',
    barColor: 'bg-amber-500',
    label: { vi: 'Thức dậy & Vệ sinh', en: 'Wake & Freshen Up' },
    place: { vi: 'Phòng trọ', en: 'Home' },
  },
  {
    phase: 'commute_street',
    time: '07:45',
    barColor: 'bg-sky-500',
    label: { vi: 'Ăn sáng & Cà phê', en: 'Street Food & Commute' },
    place: { vi: 'Phố sáng', en: 'Street' },
  },
  {
    phase: 'work_morning',
    time: '08:30',
    barColor: 'bg-indigo-500',
    label: { vi: 'Ca sáng • Chạy KPI', en: 'Morning Shift' },
    place: { vi: 'Văn phòng', en: 'Office' },
  },
  {
    phase: 'lunch_break',
    time: '12:00',
    barColor: 'bg-emerald-500',
    label: { vi: 'Ăn trưa & Ngủ gật', en: 'Lunch & Power Nap' },
    place: { vi: 'Canteen', en: 'Lounge' },
  },
  {
    phase: 'work_afternoon',
    time: '13:30',
    barColor: 'bg-orange-500',
    label: { vi: 'Ca chiều • Chốt Deadline', en: 'Afternoon Shift' },
    place: { vi: 'Văn phòng', en: 'Office' },
  },
  {
    phase: 'evening_home',
    time: '18:00',
    barColor: 'bg-violet-500',
    label: { vi: 'Nhận lương & Nghỉ ngơi', en: 'Payslip & Rest' },
    place: { vi: 'Phòng trọ', en: 'Home' },
  },
];

export function PhoneDrawer({
  sim,
  life,
  language,
  unlockedEndingsCount,
  onBuyUpgrade,
  onOpenProfile,
  onOpenRoster,
  onOpenLeaderboard,
  onOpenEndings,
  onOpenCareer,
  onOpenHelp,
  onClose,
}: PhoneDrawerProps) {
  const [tab, setTab] = useState<PhoneTab>('schedule');
  const rank = getRankById(sim.rankId);
  const nextRank = getNextRank(sim.rankId);
  const monthlySalary = calculateCurrentSalaryVnd(sim.rankId, sim.raisePercent);
  const profMeta = PROFESSION_META[life.profession];
  const currentIdx = Math.max(
    0,
    SCHEDULE_STEPS.findIndex((s) => s.phase === life.phase)
  );

  const launchModal = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:justify-end sm:p-6">
      {/* Physical iPhone Titanium Shell */}
      <div className="flex h-[min(590px,88dvh)] w-full max-w-[356px] flex-col overflow-hidden rounded-[36px] border-[5px] border-zinc-800 bg-[#f2f2f7] text-slate-900 shadow-[0_28px_75px_rgba(15,23,42,0.55)] ring-1 ring-white/40 sm:rounded-[44px]">
        {/* Top iOS Status Bar & Dynamic Island */}
        <div
          className={`flex items-center justify-between px-5 pt-3 pb-2 text-[11px] font-extrabold ${
            tab === 'apps'
              ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white'
              : 'border-b border-slate-200 bg-white text-slate-900'
          }`}
        >
          <span className="font-mono">{formatClock(life.dayMinutes)}</span>
          {/* Dynamic Island */}
          <div className="flex h-5 w-24 items-center justify-end rounded-full bg-black px-2 shadow-inner">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </div>
          <div className="flex items-center gap-1.5">
            <Signal className="h-3 w-3" />
            <BatteryCharging className="h-3.5 w-3.5 text-emerald-500" />
            <button
              type="button"
              onClick={onClose}
              title={language === 'vi' ? 'Đóng [P]' : 'Close [P]'}
              className="ml-0.5 rounded-full bg-black/10 p-1 hover:bg-black/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Active iOS Viewport */}
        <div
          className={`no-scrollbar flex-1 overflow-y-auto p-3.5 ${
            tab === 'apps'
              ? 'bg-gradient-to-br from-sky-400 via-indigo-400 to-amber-200'
              : 'bg-[#f2f2f7]'
          }`}
        >
          {tab === 'schedule' && (
            <div className="space-y-3">
              {/* Calendar Day Header */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
                <div>
                  <div className="text-[10px] font-black tracking-wider text-rose-600 uppercase">
                    {language === 'vi' ? `LỊCH NGÀY ${sim.day}` : `DAY ${sim.day} SCHEDULE`}
                  </div>
                  <div className="text-xs font-black text-slate-900">
                    {profMeta.title[language]}
                  </div>
                </div>
                <span
                  className={`rounded-xl px-2.5 py-1 text-[10px] font-black ${
                    life.lateMinutes > 0
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {life.lateMinutes > 0
                    ? language === 'vi'
                      ? `Trễ ${Math.round(life.lateMinutes)}p`
                      : `Late ${Math.round(life.lateMinutes)}m`
                    : language === 'vi'
                      ? 'Đúng giờ'
                      : 'On Time'}
                </span>
              </div>

              {(life.hasCoffeeBuff || life.broughtLunch || life.didOvertimeToday) && (
                <div className="flex flex-wrap gap-1.5">
                  {life.hasCoffeeBuff && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                      <Coffee className="h-3 w-3" />
                      {language === 'vi' ? 'Buff Cà Phê' : 'Coffee Buff'}
                    </span>
                  )}
                  {life.broughtLunch && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                      🍱 {language === 'vi' ? 'Mang cơm hộp' : 'Lunchbox'}
                    </span>
                  )}
                  {life.didOvertimeToday && (
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-800">
                      💼 {language === 'vi' ? 'Tăng ca OT' : 'Overtime'}
                    </span>
                  )}
                </div>
              )}

              {/* Clean Apple Calendar List */}
              <div className="space-y-1.5">
                {SCHEDULE_STEPS.map((step, i) => {
                  const isDone = i < currentIdx;
                  const isCurrent = i === currentIdx;
                  return (
                    <div
                      key={step.phase}
                      className={`flex items-center gap-2.5 rounded-2xl border bg-white px-3 py-2 shadow-xs transition ${
                        isCurrent
                          ? 'border-sky-400 ring-2 ring-sky-200'
                          : isDone
                            ? 'border-slate-200 opacity-65'
                            : 'border-slate-200 opacity-85'
                      }`}
                    >
                      <span className={`h-8 w-1 shrink-0 rounded-full ${step.barColor}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-extrabold text-slate-900">
                            {step.label[language]}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-slate-500">
                            {step.time}
                          </span>
                        </div>
                        <div className="text-[10px] font-medium text-slate-500">
                          {step.place[language]}
                        </div>
                      </div>
                      {isDone && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                      {isCurrent && (
                        <span className="h-2.5 w-2.5 shrink-0 animate-ping rounded-full bg-sky-500" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'bank' && (
            <div className="space-y-3">
              {/* Realistic Metallic Bank Card */}
              <div className="rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-700 p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase opacity-90">
                    <CreditCard className="h-3.5 w-3.5" />
                    VietOffice Bank
                  </span>
                  <span className="rounded-lg bg-white/20 px-2 py-0.5 text-[10px] font-extrabold">
                    {rank.title[language]}
                  </span>
                </div>
                <div className="mt-3 text-2xl font-black tracking-tight">
                  {formatSalary(sim.wallet, language)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/20 pt-2.5 text-[11px]">
                  <div>
                    <div className="opacity-75">
                      {language === 'vi' ? 'Lương tháng' : 'Monthly'}
                    </div>
                    <div className="font-black text-amber-200">
                      {formatSalary(monthlySalary, language)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="opacity-75">
                      {language === 'vi' ? 'Chi hôm nay' : 'Spent Today'}
                    </div>
                    <div className="font-black text-rose-200">
                      -{formatSalary(life.dailyExpensesVnd, language)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-black text-slate-900">
                  <span className="flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-amber-500" />
                    {language === 'vi' ? 'Thăng chức kế tiếp' : 'Next Promotion'}
                  </span>
                  <span className="text-amber-600">{sim.careerXp} XP</span>
                </div>
                {nextRank ? (
                  <>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((sim.careerXp / Math.max(1, nextRank.requiredXp)) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between text-[10px] font-bold text-slate-500">
                      <span>{nextRank.title[language]}</span>
                      <span>
                        {sim.careerXp}/{nextRank.requiredXp} XP
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="mt-1 text-[11px] font-bold text-emerald-600">
                    {language === 'vi' ? 'Đạt cấp bậc tối đa!' : 'Max Rank Reached!'}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => launchModal(onOpenCareer)}
                  className="game-btn-3d mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border-b-2 border-indigo-700 bg-indigo-500 py-2 text-xs font-black text-white hover:bg-indigo-400"
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  {language === 'vi' ? 'Xem Lộ Trình Nghề' : 'View Career Ladder'}
                </button>
              </div>
            </div>
          )}

          {tab === 'shop' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1 text-xs font-black text-slate-700">
                <span>OfficeMall • Shop</span>
                <span className="text-emerald-700">{formatSalary(sim.wallet, language)}</span>
              </div>
              {UPGRADE_DEFS.map((def) => {
                const lvl = sim.upgrades[def.id] ?? 0;
                const maxed = lvl >= def.maxLevel;
                const cost = maxed ? 0 : def.costs[lvl];
                const canBuy = !maxed && sim.wallet >= cost;
                return (
                  <div
                    key={def.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-black text-slate-900">
                          {def.name[language]}
                        </span>
                        <div className="flex gap-0.5">
                          {[0, 1, 2].map((pip) => (
                            <span
                              key={pip}
                              className={`h-1.5 w-2.5 rounded-full ${
                                pip < lvl ? 'bg-orange-500' : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="mt-0.5 text-[10px] font-medium text-slate-500">
                        {def.effectSummary[language]}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyUpgrade(def.id)}
                      className={`game-btn-3d shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-black ${
                        maxed
                          ? 'bg-emerald-100 text-emerald-700'
                          : canBuy
                            ? 'border-b-2 border-orange-700 bg-orange-500 text-white hover:bg-orange-400'
                            : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {maxed ? 'MAX' : formatSalary(cost, language)}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'apps' && (
            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                {
                  id: 'profile',
                  icon: UserCheck,
                  label: language === 'vi' ? 'Thẻ Nhân Viên' : 'ID & Avatar',
                  bg: 'from-indigo-500 to-blue-600',
                  onClick: () => launchModal(onOpenProfile),
                },
                {
                  id: 'roster',
                  icon: Users,
                  label: language === 'vi' ? 'Đồng Nghiệp' : 'Colleagues',
                  bg: 'from-sky-400 to-cyan-500',
                  onClick: () => launchModal(onOpenRoster),
                },
                {
                  id: 'leaderboard',
                  icon: Trophy,
                  label: language === 'vi' ? 'Bảng Xếp Hạng' : 'Leaderboard',
                  bg: 'from-amber-400 to-orange-500',
                  onClick: () => launchModal(onOpenLeaderboard),
                },
                {
                  id: 'endings',
                  icon: BookOpen,
                  label: `${language === 'vi' ? 'Cái Kết' : 'Endings'} (${unlockedEndingsCount}/8)`,
                  bg: 'from-violet-500 to-purple-600',
                  onClick: () => launchModal(onOpenEndings),
                },
                {
                  id: 'career',
                  icon: TrendingUp,
                  label: language === 'vi' ? 'Thăng Chức' : 'Career Path',
                  bg: 'from-emerald-400 to-teal-600',
                  onClick: () => launchModal(onOpenCareer),
                },
                {
                  id: 'help',
                  icon: HelpCircle,
                  label: language === 'vi' ? 'Hướng Dẫn' : 'Controls',
                  bg: 'from-slate-600 to-slate-800',
                  onClick: () => launchModal(onOpenHelp),
                },
              ].map((app) => {
                const Icon = app.icon;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={app.onClick}
                    className="flex flex-col items-center gap-1.5 rounded-2xl p-2 transition hover:scale-105 active:scale-95"
                  >
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${app.bg}`}
                    >
                      <Icon className="h-7 w-7" />
                    </div>
                    <span className="text-[11px] font-extrabold text-white drop-shadow">
                      {app.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom iOS Light Dock */}
        <div className="grid grid-cols-4 border-t border-slate-200 bg-white/95 px-2 pt-2 pb-2.5">
          {[
            { id: 'schedule' as const, icon: CalendarClock, label: language === 'vi' ? 'Lịch' : 'Plan' },
            { id: 'bank' as const, icon: Wallet, label: language === 'vi' ? 'Ví' : 'Bank' },
            { id: 'shop' as const, icon: ShoppingBag, label: language === 'vi' ? 'Mua' : 'Shop' },
            { id: 'apps' as const, icon: Grid2X2, label: language === 'vi' ? 'Apps' : 'Apps' },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-extrabold transition ${
                  active ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'scale-110 text-indigo-600' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
