import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Flame,
  RefreshCw,
  Sparkles,
  Trophy,
  Video,
  Zap,
} from 'lucide-react';
import { getRankById } from '../engine/ranks';
import { DEFAULT_AVATAR_CONFIG } from '../engine/storage';
import { CharacterId, EndingId, Language, PlayerAvatarConfig } from '../engine/types';
import { getStrings } from '../i18n/uiStrings';
import { CharacterAvatar } from './CharacterAvatar';
import { PlayerAvatar } from './PlayerAvatar';

interface FinalMetrics {
  kpiCurrent: number;
  kpiTarget: number;
  energy: number;
  stress: number;
  bossSuspicion: number;
  warnings: number;
}

interface GameOverModalProps {
  endingId: EndingId;
  day: number;
  rankId?: string;
  avatarConfig?: PlayerAvatarConfig;
  decisionsCount: number;
  score?: number;
  finalMetrics?: FinalMetrics;
  isNewEnding: boolean;
  reviveUsed: boolean;
  language: Language;
  onRevive: () => void;
  onRestart: () => void;
  onOpenEndings: () => void;
  onOpenLeaderboard?: () => void;
}

function getVisualEndingMeta(
  endingId: EndingId,
  language: Language,
  finalMetrics?: FinalMetrics
): {
  stamp: string;
  tip: string;
  npcId?: CharacterId;
  accentBorder: string;
  stampClass: string;
} {
  if (endingId === 'boss_low') {
    return {
      stamp: language === 'vi' ? 'BỊ SẾP BẮT QUẢ TANG!' : 'CAUGHT SLACKING!',
      tip:
        language === 'vi'
          ? '💡 Bấm [Tab] ngay khi Sếp lại gần hoặc dùng [2] Excel Giả!'
          : '💡 Hit [Tab] before Boss approaches or use [2] Fake Excel!',
      npcId: 'boss_minh',
      accentBorder: 'border-rose-500/50 from-rose-950/80 via-slate-900 to-slate-950',
      stampClass: 'border-rose-400 bg-rose-500/20 text-rose-300',
    };
  }

  if (endingId === 'kpi_low') {
    return {
      stamp: language === 'vi' ? 'TRƯỢT CHỈ TIÊU KPI!' : 'TERMINATED: KPI!',
      tip:
        language === 'vi'
          ? '💡 Duyệt Mail, Fix Bug & Soi Excel nhanh để đạt KPI trước 18:00!'
          : '💡 Clear Mail, Debug & Excel tasks before 18:00 to hit KPI!',
      npcId: 'hr_lan',
      accentBorder: 'border-amber-500/50 from-amber-950/75 via-slate-900 to-slate-950',
      stampClass: 'border-amber-400 bg-amber-500/20 text-amber-300',
    };
  }

  if (endingId === 'team_low') {
    return {
      stamp: language === 'vi' ? 'MẤT TINH THẦN TEAM!' : 'TEAM COLLAPSED!',
      tip:
        language === 'vi'
          ? '💡 Trả lời Slack đồng nghiệp & cứu bug kịp thời!'
          : '💡 Reply to team Slack pings & save urgent bugs!',
      npcId: 'peer_linh',
      accentBorder: 'border-indigo-500/50 from-indigo-950/75 via-slate-900 to-slate-950',
      stampClass: 'border-indigo-400 bg-indigo-500/20 text-indigo-300',
    };
  }

  const outOfEnergy = (finalMetrics?.energy ?? 50) <= 0;
  return {
    stamp: outOfEnergy
      ? language === 'vi'
        ? 'CẠN NĂNG LƯỢNG!'
        : 'OUT OF ENERGY!'
      : language === 'vi'
        ? 'QUÁ TẢI STRESS!'
        : 'STRESS OVERLOAD!',
    tip: outOfEnergy
      ? language === 'vi'
        ? '☕ Dùng [1] Espresso hoặc bấm [F] ra Quầy Cà Phê pha ly mới!'
        : '☕ Use [1] Espresso or press [F] to brew coffee in 3D!'
      : language === 'vi'
        ? '📱 Lướt ChillFeed (nhớ bấm [Tab] né Sếp) hoặc ra Quầy Cà Phê xả Stress!'
        : '📱 Scroll ChillFeed (dodge Boss with [Tab]) or visit the Lounge!',
    accentBorder: 'border-purple-500/50 from-purple-950/80 via-slate-900 to-slate-950',
    stampClass: 'border-purple-400 bg-purple-500/20 text-purple-200',
  };
}

export function GameOverModal({
  endingId,
  day,
  rankId = 'intern',
  avatarConfig = DEFAULT_AVATAR_CONFIG,
  decisionsCount,
  score = 0,
  finalMetrics,
  isNewEnding,
  reviveUsed,
  language,
  onRevive,
  onRestart,
  onOpenEndings,
  onOpenLeaderboard,
}: GameOverModalProps) {
  const rank = getRankById(rankId);
  const t = getStrings(language);
  const visual = getVisualEndingMeta(endingId, language, finalMetrics);

  const kpiPct = finalMetrics
    ? Math.min(100, Math.round((finalMetrics.kpiCurrent / Math.max(1, finalMetrics.kpiTarget)) * 100))
    : 0;
  const energyPct = Math.round(finalMetrics?.energy ?? 0);
  const stressPct = Math.round(finalMetrics?.stress ?? 0);
  const suspPct = Math.round(finalMetrics?.bossSuspicion ?? 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md sm:p-4">
      <div
        className={`no-scrollbar max-h-[90dvh] w-full max-w-[410px] overflow-y-auto rounded-3xl border bg-gradient-to-b ${visual.accentBorder} p-4 shadow-2xl sm:p-5`}
      >
        {/* Visual Character Scene Header */}
        <div className="flex items-center gap-3.5">
          {visual.npcId ? (
            <CharacterAvatar
              characterId={visual.npcId}
              size={72}
              variant="portrait"
              className="ring-2 ring-rose-400/50"
            />
          ) : (
            <PlayerAvatar
              config={avatarConfig}
              mood="danger"
              size={72}
              className="ring-2 ring-purple-400/50"
            />
          )}

          <div className="min-w-0 flex-1">
            {isNewEnding && (
              <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[9px] font-extrabold text-amber-300 ring-1 ring-amber-400/40">
                <Sparkles className="h-2.5 w-2.5" />
                {t.newEndingBadge}
              </span>
            )}
            <div
              className={`inline-block -rotate-1 rounded-xl border-2 px-3 py-1 text-sm font-black tracking-wide uppercase ${visual.stampClass}`}
            >
              {visual.stamp}
            </div>
            <div className="mt-1.5 text-xs font-bold text-slate-300">
              {t.dayLabel} {day} • {rank.title[language]}
            </div>
          </div>
        </div>

        {/* Visual 4-Meter Cause Breakdown */}
        {finalMetrics && (
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-950/75 p-3">
            <div>
              <div className="flex items-center justify-between text-[10px] font-bold text-sky-300">
                <span className="flex items-center gap-1">
                  <BarChart3 className="h-3 w-3" />
                  KPI
                </span>
                <span>
                  {Math.floor(finalMetrics.kpiCurrent)}/{finalMetrics.kpiTarget}
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full ${endingId === 'kpi_low' ? 'bg-rose-500' : 'bg-sky-400'}`}
                  style={{ width: `${kpiPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] font-bold text-emerald-300">
                <span className="flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  {t.hud.energyLabel}
                </span>
                <span>{energyPct}%</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full ${energyPct <= 0 ? 'bg-rose-500' : 'bg-emerald-400'}`}
                  style={{ width: `${energyPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] font-bold text-violet-300">
                <span className="flex items-center gap-1">
                  <Flame className="h-3 w-3" />
                  Stress
                </span>
                <span>{stressPct}%</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full ${stressPct >= 100 ? 'bg-rose-500' : 'bg-violet-400'}`}
                  style={{ width: `${stressPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] font-bold text-amber-300">
                <span className="flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  {t.hud.bossAlertLabel}
                </span>
                <span>{suspPct}%</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full ${suspPct >= 100 ? 'bg-rose-500' : 'bg-amber-400'}`}
                  style={{ width: `${suspPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Quick 1-line Action Tip */}
        <div className="mt-3 rounded-xl border border-white/10 bg-slate-950/65 px-3 py-2 text-xs font-semibold text-slate-200">
          {visual.tip}
        </div>

        {/* Compact Score Summary */}
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-slate-800/80 bg-slate-950/70 p-2.5 text-center">
          <div>
            <div className="text-[10px] text-slate-400">{t.daysSurvived}</div>
            <div className="text-base font-extrabold text-white">{day}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">{t.decisionsMade}</div>
            <div className="text-base font-extrabold text-sky-300">{decisionsCount}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">{t.scoreReached}</div>
            <div className="text-base font-extrabold text-emerald-300">{score}</div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 space-y-2">
          {!reviveUsed ? (
            <button
              type="button"
              onClick={onRevive}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/50 bg-amber-500/20 py-3 text-sm font-extrabold text-amber-200 transition hover:bg-amber-500/30 active:scale-[0.98]"
            >
              <Video className="h-4 w-4" />
              {t.reviveBtn}
            </button>
          ) : (
            <div className="text-center text-[11px] font-medium text-slate-400">
              {t.reviveUsed}
            </div>
          )}

          <button
            type="button"
            onClick={onRestart}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-sm font-extrabold text-slate-950 transition hover:bg-slate-200 active:scale-[0.98]"
          >
            <RefreshCw className="h-4 w-4" />
            {t.playAgain}
          </button>

          <div className="grid grid-cols-2 gap-2">
            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900/80 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                {t.viewLeaderboard}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenEndings}
              className={`flex items-center justify-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900/80 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800 ${
                onOpenLeaderboard ? '' : 'col-span-2'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-indigo-300" />
              {t.viewEndings}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
