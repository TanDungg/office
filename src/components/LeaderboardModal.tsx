import { useEffect, useState } from 'react';
import { Medal, Trophy, X } from 'lucide-react';
import { formatSalary, getRankById } from '../engine/ranks';
import { Language, LeaderboardEntry } from '../engine/types';
import { getStrings } from '../i18n/uiStrings';
import * as api from '../services/api';
import { PlayerAvatar } from './PlayerAvatar';

interface LeaderboardModalProps {
  currentUserId: string | null;
  language: Language;
  onClose: () => void;
}

export function LeaderboardModal({
  currentUserId,
  language,
  onClose,
}: LeaderboardModalProps) {
  const t = getStrings(language);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .fetchLeaderboard()
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch(() => {
        if (active) setError(t.leaderboardError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.leaderboardError]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[85vh] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <Trophy className="h-5 w-5 text-amber-400" />
              {t.leaderboardTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{t.leaderboardSub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto p-4">
          {loading ? (
            <p className="py-10 text-center text-xs text-slate-400">
              {t.leaderboardLoading}
            </p>
          ) : error ? (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-center text-xs text-amber-200">
              {error}
            </div>
          ) : entries.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              {t.leaderboardEmpty}
            </p>
          ) : (
            entries.map((entry, idx) => {
              const rank = getRankById(entry.highestRankId);
              const isMe = currentUserId === entry.userId;
              const medalColor =
                idx === 0
                  ? 'text-amber-400'
                  : idx === 1
                    ? 'text-slate-300'
                    : idx === 2
                      ? 'text-orange-400'
                      : 'text-slate-500';

              return (
                <div
                  key={entry.userId}
                  className={`flex items-center gap-3 rounded-2xl border p-2.5 ${
                    isMe
                      ? 'border-indigo-400/60 bg-indigo-500/15'
                      : 'border-slate-800 bg-slate-950/75'
                  }`}
                >
                  <div className={`flex w-6 shrink-0 items-center justify-center text-sm font-extrabold ${medalColor}`}>
                    {idx < 3 ? <Medal className="h-4 w-4" /> : `#${idx + 1}`}
                  </div>

                  <PlayerAvatar config={entry.avatarConfig} size={42} />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-extrabold text-white">
                        {entry.displayName}
                      </span>
                      {isMe && (
                        <span className="rounded bg-indigo-500 px-1.5 py-0.2 text-[9px] font-extrabold text-white">
                          {t.youTag}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[10px] text-slate-400">
                      {rank.title[language]} • {formatSalary(entry.currentSalary ?? rank.baseSalaryVnd, language)} • {entry.endingsCount}/8 {t.endingsLabel}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-extrabold text-emerald-300">
                      {entry.bestDays}
                    </div>
                    <div className="text-[10px] text-slate-400">{t.daysUnit}</div>
                  </div>
                </div>
              );
            })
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
