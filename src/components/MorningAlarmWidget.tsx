import { AlarmClock, Moon } from 'lucide-react';
import { Language } from '../engine/types';
import { formatClock } from '../lifeSim/lifeEngine';
import { LifeState } from '../lifeSim/types';

interface MorningAlarmWidgetProps {
  life: LifeState;
  language: Language;
  liveMode?: boolean;
  compactMode?: boolean;
  onPerformAction: (actionId: string) => void;
}

export function MorningAlarmWidget({
  life,
  language,
  liveMode = false,
  compactMode = false,
  onPerformAction,
}: MorningAlarmWidgetProps) {
  if (
    life.phase !== 'morning_home' ||
    life.actor.pose !== 'sleep' ||
    life.activeAction !== null
  ) {
    return null;
  }

  const snoozedAlready = life.morningDone.includes('snooze_15m');
  const isCompact = compactMode || liveMode;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4 ${
        isCompact ? 'top-1/2 -translate-y-1/2' : 'top-24'
      }`}
    >
      <div
        className={`pointer-events-auto flex w-full flex-col items-center rounded-[26px] border-2 border-white bg-white/94 text-center text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.22)] backdrop-blur-xl ${
          isCompact ? 'max-w-[240px] p-3' : 'max-w-[300px] p-4'
        }`}
      >
        <div
          className={`flex animate-bounce items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md ${
            isCompact ? 'h-10 w-10' : 'h-12 w-12'
          }`}
        >
          <AlarmClock className={isCompact ? 'h-5 w-5' : 'h-6 w-6'} />
        </div>
        <div
          className={`mt-1.5 font-mono font-black tracking-tight text-slate-900 ${
            isCompact ? 'text-2xl' : 'text-3xl'
          }`}
        >
          {formatClock(life.dayMinutes)}
        </div>
        {!isCompact && (
          <div className="text-[11px] font-bold text-slate-500">
            {language === 'vi' ? 'Báo thức buổi sáng • Điện thoại đang reo' : 'Morning Alarm Ringing'}
          </div>
        )}

        <div className="mt-2.5 flex w-full flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onPerformAction('wake_up')}
            className="game-btn-3d w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-2 text-xs font-black text-white shadow hover:bg-emerald-400"
          >
            ⏰ {language === 'vi' ? 'Thức dậy' : 'Wake Up'}
          </button>

          {!snoozedAlready && (
            <button
              type="button"
              onClick={() => onPerformAction('snooze_15m')}
              className="game-btn-3d flex w-full items-center justify-center gap-1.5 rounded-2xl border border-amber-300 border-b-[3px] border-b-amber-400 bg-amber-50 py-1.5 text-[11px] font-extrabold text-amber-800 hover:bg-amber-100"
            >
              <Moon className="h-3.5 w-3.5" />
              {language === 'vi' ? 'Ngủ nướng +15p' : 'Snooze +15m'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
