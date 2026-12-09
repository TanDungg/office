import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Briefcase,
  ChevronRight,
  Dices,
  Globe,
  HelpCircle,
  LogIn,
  Play,
  Radio,
  RotateCw,
  TrendingUp,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatSalary, getNextRank, getRankById } from '../engine/ranks';
import { AccountPayload, Language, PersistedProgress } from '../engine/types';
import { Saved3DProgress } from '../game3d/types';
import { getStrings } from '../i18n/uiStrings';
import { PROFESSION_META } from '../lifeSim/lifeEngine';
import { ProfessionId, SavedLifeProgress } from '../lifeSim/types';
import { PlayerAvatar } from './PlayerAvatar';

interface StartScreenProps {
  progress: PersistedProgress;
  account: AccountPayload | null;
  resumableSave: SavedLifeProgress | Saved3DProgress | null;
  selectedProfession: ProfessionId;
  liveMode?: boolean;
  compactMode?: boolean;
  onToggleLiveMode?: () => void;
  onSelectProfession: (prof: ProfessionId) => void;
  onUpdateDisplayName: (name: string) => void;
  onStartNew: () => void;
  onResume: () => void;
  onOpenEndings: () => void;
  onOpenRoster: () => void;
  onOpenLeaderboard: () => void;
  onOpenCareer: () => void;
  onOpenHelp: () => void;
  onOpenProfile: () => void;
  onOpenAuth: () => void;
  onToggleLanguage: (lang: Language) => void;
  onToggleSound: () => void;
}

const GUEST_NICKNAMES_VI = [
  'Minh Dev',
  'Thảo Kế Toán',
  'Huy Growth',
  'Linh Thực Tập',
  'Tuấn KPI',
  'Vy Deadline',
  'Khánh Cà Phê',
];

const GUEST_NICKNAMES_EN = [
  'Alex Dev',
  'Sam Finance',
  'Mia Growth',
  'Leo Intern',
  'Chris KPI',
  'Noah Coffee',
];

function isGenericDefaultName(name: string): boolean {
  const trimmed = name.trim();
  return !trimmed || trimmed === 'Nhân viên mới' || trimmed === 'New Hire';
}

export function StartScreen({
  progress,
  account,
  resumableSave,
  selectedProfession,
  liveMode = false,
  compactMode = false,
  onToggleLiveMode,
  onSelectProfession,
  onUpdateDisplayName,
  onStartNew,
  onResume,
  onOpenEndings,
  onOpenRoster,
  onOpenLeaderboard,
  onOpenCareer,
  onOpenHelp,
  onOpenProfile,
  onOpenAuth,
  onToggleLanguage,
  onToggleSound,
}: StartScreenProps) {
  const t = getStrings(progress.language);
  const isVi = progress.language === 'vi';
  const bestRank = getRankById(progress.highestRankId);
  const currentXp = progress.careerXp ?? 0;
  const nextRank = getNextRank(bestRank.id);
  const xpPct = nextRank
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((currentXp - bestRank.requiredXp) /
              Math.max(1, nextRank.requiredXp - bestRank.requiredXp)) *
              100
          )
        )
      )
    : 100;

  const [nicknameDraft, setNicknameDraft] = useState(progress.displayName);
  const [showGuestOnboarding, setShowGuestOnboarding] = useState(false);
  const isCompact = compactMode || liveMode;

  useEffect(() => {
    setNicknameDraft(progress.displayName);
  }, [progress.displayName]);

  const rollRandomNickname = () => {
    const pool = isVi ? GUEST_NICKNAMES_VI : GUEST_NICKNAMES_EN;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setNicknameDraft(pick);
    onUpdateDisplayName(pick);
  };

  const handleStartClick = () => {
    if (!account && isGenericDefaultName(nicknameDraft)) {
      setShowGuestOnboarding(true);
      return;
    }
    const finalName = nicknameDraft.trim() || (isVi ? 'Nhân viên mới' : 'New Hire');
    onUpdateDisplayName(finalName);
    onStartNew();
  };

  const confirmGuestOnboarding = () => {
    const pool = isVi ? GUEST_NICKNAMES_VI : GUEST_NICKNAMES_EN;
    const fallback = pool[0];
    const finalName = nicknameDraft.trim() || fallback;
    setNicknameDraft(finalName);
    onUpdateDisplayName(finalName);
    setShowGuestOnboarding(false);
    onStartNew();
  };

  return (
    <div
      className={`pointer-events-none relative z-10 flex h-full w-full flex-col justify-between gap-2 overflow-y-auto no-scrollbar safe-top safe-bottom ${
        isCompact ? 'px-2.5' : 'p-3 sm:p-6'
      }`}
    >
      {/* Top Floating Brand + Quick Settings Bar */}
      <div
        className={`flex items-center justify-between gap-1.5 ${
          isCompact ? 'flex-nowrap' : 'flex-wrap'
        }`}
      >
        <div
          className={`pointer-events-auto inline-flex min-w-0 items-center gap-2 rounded-2xl border border-white/80 bg-white/90 shadow-[0_8px_24px_rgba(15,23,42,0.14)] backdrop-blur-md ${
            isCompact ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
          }`}
        >
          <div
            className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow ${
              isCompact ? 'h-7 w-7' : 'h-9 w-9'
            }`}
          >
            <Briefcase className={isCompact ? 'h-4 w-4' : 'h-5 w-5'} />
          </div>
          <div className="min-w-0">
            <h1
              className={`truncate font-black tracking-tight text-slate-900 ${
                isCompact ? 'text-xs' : 'text-sm sm:text-base'
              }`}
            >
              {t.appTitle}
            </h1>
            {!isCompact && (
              <p className="text-[10px] font-bold text-sky-700">{t.packBadge} • 24h Life Sim</p>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1 rounded-2xl border border-white/80 bg-white/90 p-1 shadow-[0_8px_24px_rgba(15,23,42,0.14)] backdrop-blur-md">
          {!liveMode && onToggleLiveMode && (
            <button
              type="button"
              onClick={onToggleLiveMode}
              className={`inline-flex items-center gap-1 rounded-xl bg-rose-50 font-black text-rose-700 transition hover:bg-rose-100 ${
                isCompact ? 'px-2 py-1.5 text-[11px]' : 'px-2.5 py-1.5 text-xs'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              {isCompact ? 'LIVE' : 'LIVE 9:16'}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenHelp}
            title={t.help.title}
            className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2 py-1.5 text-xs font-extrabold text-sky-700 hover:bg-sky-100"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {!isCompact && '?'}
          </button>

          <button
            type="button"
            onClick={() => onToggleLanguage(progress.language === 'vi' ? 'en' : 'vi')}
            className="inline-flex items-center gap-1 rounded-xl bg-stone-100 px-2 py-1.5 text-[11px] font-extrabold text-slate-800 hover:bg-stone-200"
          >
            <Globe className="h-3.5 w-3.5 text-sky-600" />
            {progress.language.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={progress.soundEnabled ? t.soundOn : t.soundOff}
            className="rounded-xl bg-stone-100 p-1.5 text-slate-800 hover:bg-stone-200"
          >
            {progress.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {account ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2 py-1.5 text-[11px] font-extrabold text-emerald-800 hover:bg-emerald-100"
            >
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
              {!isCompact && `@${account.user.username}`}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow hover:bg-indigo-500"
            >
              <LogIn className="h-3.5 w-3.5" />
              {!isCompact && t.tabLogin}
            </button>
          )}
        </div>
      </div>

      {/* Physical Lanyard Employee ID Card & Start Dock */}
      <div
        className={`pointer-events-auto flex w-full flex-col self-center ${
          isCompact ? 'mx-auto mt-1 max-w-[390px]' : 'mt-4 max-w-[400px] sm:self-start'
        }`}
      >
        {/* Lanyard Strap Clip Illusion */}
        {!isCompact && (
          <div className="mx-auto -mb-2.5 z-10 flex flex-col items-center">
            <div className="h-4 w-10 rounded-t-md bg-gradient-to-b from-indigo-700 to-indigo-500 shadow" />
            <div className="h-2.5 w-7 rounded-sm border border-slate-400 bg-gradient-to-b from-slate-200 to-slate-400 shadow-sm" />
          </div>
        )}

        <div className="overflow-hidden rounded-[24px] border-2 border-white bg-white/95 text-slate-900 shadow-[0_24px_55px_rgba(15,23,42,0.28)] backdrop-blur-xl">
          {/* ID Card Header Strip */}
          <div
            className={`flex items-center justify-between bg-gradient-to-r from-sky-600 via-indigo-600 to-emerald-600 px-3.5 text-white ${
              isCompact ? 'py-2' : 'pt-3.5 pb-2.5'
            }`}
          >
            <div>
              <div className="text-[9px] font-black tracking-widest uppercase opacity-80">
                EMPLOYEE STAFF BADGE
              </div>
              <div className="text-xs font-extrabold">{t.appSubtitle}</div>
            </div>
            <div className="rounded-lg bg-white/20 px-2 py-0.5 font-mono text-[10px] font-black">
              NO.{String(progress.totalRuns + 101).padStart(4, '0')}
            </div>
          </div>

          <div className={isCompact ? 'space-y-2 p-2.5' : 'space-y-3 p-4'}>
            {/* Employee Photo & Inline Nickname */}
            <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50/90 p-2.5">
              <button
                type="button"
                onClick={onOpenProfile}
                title={t.profileTitle}
                className="group relative shrink-0 rounded-2xl border-2 border-white bg-sky-100 p-0.5 shadow"
              >
                <PlayerAvatar config={progress.avatarConfig} mood="happy" size={isCompact ? 44 : 52} />
              </button>

              <div className="min-w-0 flex-1 text-left">
                {!account ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      maxLength={24}
                      value={nicknameDraft}
                      onChange={(e) => {
                        setNicknameDraft(e.target.value);
                        if (e.target.value.trim()) {
                          onUpdateDisplayName(e.target.value);
                        }
                      }}
                      placeholder={isVi ? 'Nhập biệt danh...' : 'Enter nickname...'}
                      className="w-full rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs font-black text-slate-900 outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={rollRandomNickname}
                      title={isVi ? 'Đổi tên ngẫu nhiên' : 'Random Nickname'}
                      className="shrink-0 rounded-lg border border-stone-300 bg-white p-1.5 text-indigo-600 hover:bg-indigo-50"
                    >
                      <Dices className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <span className="truncate text-sm font-black text-slate-900">
                      {progress.displayName}
                    </span>
                    <BadgeCheck className="h-4 w-4 shrink-0 text-sky-600" />
                  </div>
                )}
                <div className="mt-0.5 truncate text-[11px] font-bold text-slate-600">
                  {bestRank.title[progress.language]}
                  {progress.currentSalary
                    ? ` • ${formatSalary(progress.currentSalary, progress.language)}`
                    : ''}
                </div>
                {nextRank && (
                  <div className="mt-1">
                    <div className="flex justify-between text-[9px] font-extrabold text-slate-500">
                      <span>XP → {nextRank.title[progress.language]}</span>
                      <span>
                        {currentXp}/{nextRank.requiredXp}
                      </span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenProfile}
                title={t.profileTitle}
                className="rounded-xl bg-white p-1.5 text-slate-500 shadow-sm ring-1 ring-stone-200 hover:text-slate-900"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Compact Stats Pills */}
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl border border-stone-200 bg-stone-50 py-1.5">
                <div className="text-[9px] font-bold text-slate-500">{t.bestDays}</div>
                <div className="text-sm font-black text-slate-900">{progress.bestDays}</div>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 py-1.5 px-1">
                <div className="text-[9px] font-bold text-slate-500">{t.highestRank}</div>
                <div className="truncate text-[11px] font-black text-amber-700">
                  {bestRank.title[progress.language]}
                </div>
              </div>
              <div className="rounded-xl border border-stone-200 bg-stone-50 py-1.5">
                <div className="text-[9px] font-bold text-slate-500">{t.endingsLabel}</div>
                <div className="text-sm font-black text-emerald-700">
                  {progress.unlockedEndings.length}/8
                </div>
              </div>
            </div>

            {/* 3-Profession Selector */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-black tracking-wide text-slate-500 uppercase">
                <span>
                  {isVi ? 'Chọn phòng ban thực tập' : 'Select Department'}
                </span>
                <span className="font-mono text-indigo-600">06:30 → 22:00</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['engineering', 'finance', 'marketing'] as const).map((profId) => {
                  const pm = PROFESSION_META[profId];
                  const active = selectedProfession === profId;
                  return (
                    <button
                      key={profId}
                      type="button"
                      onClick={() => onSelectProfession(profId)}
                      className={`game-btn-3d rounded-xl border p-2 text-left ${
                        active
                          ? 'border-indigo-500 border-b-[3px] border-b-indigo-600 bg-indigo-50 shadow-sm'
                          : 'border-stone-200 border-b-[3px] border-b-stone-300 bg-white hover:bg-stone-50'
                      }`}
                    >
                      <div className="text-[11px] font-black text-slate-900">
                        {profId === 'engineering'
                          ? '💻 IT Dev'
                          : profId === 'finance'
                            ? isVi
                              ? '📊 Kế toán'
                              : '📊 Finance'
                            : '📣 Marketing'}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[9px] leading-tight font-semibold text-slate-500">
                        {pm.tabLabels.map((l) => l[progress.language]).join(' • ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tactile 3D Primary Play CTA */}
            {resumableSave &&
            (resumableSave.day > 1 ||
              ((resumableSave as Partial<SavedLifeProgress>).phase &&
                (resumableSave as Partial<SavedLifeProgress>).phase !== 'morning_home')) ? (
              <div className="grid grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={onResume}
                  className="game-btn-3d col-span-3 flex items-center justify-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3 text-sm font-black text-white shadow-lg hover:bg-emerald-400"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {t.resumeShift} ({t.dayShort} {resumableSave.day})
                </button>
                <button
                  type="button"
                  onClick={handleStartClick}
                  className="game-btn-3d col-span-2 flex items-center justify-center gap-1 rounded-2xl border border-stone-300 border-b-4 border-b-stone-400 bg-stone-100 py-3 text-xs font-extrabold text-slate-800 hover:bg-stone-200"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  {isVi ? 'Ngày 1' : 'Day 1'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleStartClick}
                className="game-btn-3d flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-sm font-black text-white shadow-lg hover:brightness-105"
              >
                <Play className="h-4 w-4 fill-current" />
                {isVi
                  ? 'BẮT ĐẦU NGÀY MỚI (06:30)'
                  : 'START NEW DAY (06:30)'}
              </button>
            )}

            {/* Quick Bottom Apps Row */}
            <div className="grid grid-cols-4 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={onOpenCareer}
                className="flex items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-[10px] font-extrabold text-emerald-800 hover:bg-emerald-100"
              >
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                <span className="truncate">{t.career.tabLadder}</span>
              </button>

              <button
                type="button"
                onClick={onOpenRoster}
                className="flex items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 py-2 text-[10px] font-extrabold text-slate-700 hover:bg-stone-100"
              >
                <Users className="h-3.5 w-3.5 text-sky-600" />
                <span className="truncate">{t.viewCast}</span>
              </button>

              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="flex items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 py-2 text-[10px] font-extrabold text-slate-700 hover:bg-stone-100"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                <span className="truncate">{t.viewLeaderboard}</span>
              </button>

              <button
                type="button"
                onClick={onOpenEndings}
                className="flex items-center justify-center gap-1 rounded-xl border border-stone-200 bg-stone-50 py-2 text-[10px] font-extrabold text-slate-700 hover:bg-stone-100"
              >
                <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                <span className="truncate">{progress.unlockedEndings.length}/8</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Guest Onboarding Modal (Shown if guest hasn't customized nickname yet) */}
      {showGuestOnboarding && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div className="no-scrollbar max-h-[90dvh] w-full max-w-[400px] overflow-y-auto rounded-[28px] border-2 border-white bg-white text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-sky-600 px-5 py-3.5 text-white">
              <div>
                <div className="text-[10px] font-black tracking-wider uppercase opacity-80">
                  {isVi ? 'HỒ SƠ THỰC TẬP SINH' : 'NEW HIRE SETUP'}
                </div>
                <h2 className="text-base font-black">
                  {isVi ? 'Chọn Tên & Ngành Nghề' : 'Pick Nickname & Career'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuestOnboarding(false)}
                className="rounded-full bg-white/20 p-1.5 hover:bg-white/30"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-xs font-black text-slate-700">
                  {isVi ? 'Biệt danh nhân viên (Nickname)' : 'Your Nickname'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    autoFocus
                    maxLength={24}
                    value={nicknameDraft}
                    onChange={(e) => setNicknameDraft(e.target.value)}
                    placeholder={isVi ? 'Ví dụ: Minh Dev, Thảo Kế toán...' : 'e.g. Alex Dev'}
                    className="flex-1 rounded-xl border-2 border-stone-200 bg-stone-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={rollRandomNickname}
                    className="rounded-xl border border-stone-200 bg-stone-100 px-3 text-indigo-600 hover:bg-indigo-50"
                    title={isVi ? 'Gợi ý tên' : 'Random'}
                  >
                    <Dices className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-black text-slate-700">
                  {isVi ? 'Công việc bạn muốn trải nghiệm' : 'Choose Your Profession'}
                </div>
                <div className="space-y-2">
                  {(['engineering', 'finance', 'marketing'] as const).map((profId) => {
                    const pm = PROFESSION_META[profId];
                    const active = selectedProfession === profId;
                    return (
                      <button
                        key={profId}
                        type="button"
                        onClick={() => onSelectProfession(profId)}
                        className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200'
                            : 'border-stone-200 bg-white hover:bg-stone-50'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-black text-slate-900">
                            {profId === 'engineering'
                              ? '💻 '
                              : profId === 'finance'
                                ? '📊 '
                                : '📣 '}
                            {pm.title[progress.language]}
                          </div>
                          <div className="mt-0.5 text-[10px] font-medium text-slate-500">
                            {pm.shortDesc[progress.language]}
                          </div>
                        </div>
                        {active && (
                          <span className="shrink-0 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-black text-white">
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={confirmGuestOnboarding}
                className="game-btn-3d flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3.5 text-sm font-black text-white shadow-lg hover:bg-emerald-400"
              >
                <Play className="h-4 w-4 fill-current" />
                {isVi ? 'Vào Phòng Trọ Bắt Đầu (06:30) →' : 'Start Workday (06:30) →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
