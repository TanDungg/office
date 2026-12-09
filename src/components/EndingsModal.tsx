import { CheckCircle2, Lock, X } from 'lucide-react';
import { ENDING_LIST } from '../engine/endings';
import { EndingId, Language } from '../engine/types';
import { getStrings } from '../i18n/uiStrings';

interface EndingsModalProps {
  unlockedEndings: EndingId[];
  language: Language;
  onClose: () => void;
}

export function EndingsModal({ unlockedEndings, language, onClose }: EndingsModalProps) {
  const t = getStrings(language);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[85vh] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              {t.endingsModalTitle} ({unlockedEndings.length}/8)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{t.endingsModalSub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto p-4">
          {ENDING_LIST.map((ending) => {
            const unlocked = unlockedEndings.includes(ending.id);
            return (
              <div
                key={ending.id}
                className={`rounded-2xl border p-3.5 ${
                  unlocked
                    ? `bg-gradient-to-r ${ending.accentClass}`
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">
                    {unlocked ? ending.title[language] : t.lockedEndingTitle}
                  </span>
                  {unlocked ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                  )}
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {unlocked ? ending.description[language] : ending.hint[language]}
                </p>
              </div>
            );
          })}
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
