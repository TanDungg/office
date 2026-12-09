import { useEffect, useRef, useState } from 'react';
import { Language } from '../engine/types';
import { formatClock } from '../lifeSim/lifeEngine';
import { DayPhase } from '../lifeSim/types';

interface PhaseTransitionBannerProps {
  phase: DayPhase;
  dayMinutes: number;
  language: Language;
  liveMode?: boolean;
  compactMode?: boolean;
}

const PHASE_BANNER_CONFIG: Record<
  DayPhase,
  { emoji: string; vi: string; en: string; accent: string; dark?: boolean }
> = {
  morning_home: {
    emoji: '🏠',
    vi: 'PHÒNG TRỌ • BUỔI SÁNG',
    en: 'HOME • MORNING',
    accent: 'border-l-amber-500',
  },
  commute_street: {
    emoji: '🛵',
    vi: 'PHỐ SÁNG • ĐI LÀM',
    en: 'MORNING STREET',
    accent: 'border-l-sky-500',
  },
  work_morning: {
    emoji: '💼',
    vi: 'CÔNG TY • CA SÁNG',
    en: 'OFFICE • MORNING SHIFT',
    accent: 'border-l-indigo-500',
  },
  lunch_break: {
    emoji: '🍱',
    vi: 'GIỜ NGHỈ TRƯA',
    en: 'LUNCH BREAK',
    accent: 'border-l-emerald-500',
  },
  work_afternoon: {
    emoji: '🔥',
    vi: 'CÔNG TY • CA CHIỀU',
    en: 'OFFICE • AFTERNOON SHIFT',
    accent: 'border-l-orange-500',
  },
  evening_home: {
    emoji: '🌙',
    vi: 'TAN LÀM • VỀ NHÀ',
    en: 'EVENING AT HOME',
    accent: 'border-l-indigo-400',
    dark: true,
  },
};

export function PhaseTransitionBanner({
  phase,
  dayMinutes,
  language,
  liveMode = false,
  compactMode = false,
}: PhaseTransitionBannerProps) {
  const prevPhaseRef = useRef<DayPhase>(phase);
  const [visiblePhase, setVisiblePhase] = useState<DayPhase | null>(null);

  useEffect(() => {
    if (prevPhaseRef.current === phase) return;
    prevPhaseRef.current = phase;
    setVisiblePhase(phase);
    const timer = window.setTimeout(() => {
      setVisiblePhase((curr) => (curr === phase ? null : curr));
    }, 1650);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (!visiblePhase) return null;
  const cfg = PHASE_BANNER_CONFIG[visiblePhase];

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4 ${
        liveMode ? 'top-56' : compactMode ? 'top-32' : 'top-24'
      }`}
    >
      <div
        className={`flex items-center gap-3 rounded-2xl border border-l-[6px] px-4 py-2.5 shadow-2xl backdrop-blur-xl transition-all ${cfg.accent} ${
          cfg.dark
            ? 'border-slate-700 bg-slate-900/92 text-white'
            : 'border-white/90 bg-white/94 text-slate-900'
        }`}
      >
        <span className="text-xl">{cfg.emoji}</span>
        <div>
          <div
            className={`font-mono text-[11px] font-extrabold ${
              cfg.dark ? 'text-sky-300' : 'text-slate-500'
            }`}
          >
            {formatClock(dayMinutes)}
          </div>
          <div className="text-sm font-black tracking-wide uppercase">
            {cfg[language]}
          </div>
        </div>
      </div>
    </div>
  );
}
