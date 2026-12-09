import { useState } from 'react';
import { Lightbulb, Quote, Users, X } from 'lucide-react';
import { CHARACTER_LIST, CharacterProfile } from '../engine/characters';
import { CharacterEncounters, Language } from '../engine/types';
import { getStrings } from '../i18n/uiStrings';
import { CharacterAvatar } from './CharacterAvatar';

interface RosterModalProps {
  encounters: CharacterEncounters;
  language: Language;
  onClose: () => void;
}

export function RosterModal({ encounters, language, onClose }: RosterModalProps) {
  const t = getStrings(language);
  const [selected, setSelected] = useState<CharacterProfile>(CHARACTER_LIST[0]);
  const selectedCount = encounters[selected.id] ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[88vh] w-full max-w-[430px] flex-col overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <Users className="h-5 w-5 text-indigo-400" />
              {t.rosterTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{t.rosterSub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Character Selector Strip */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-slate-800 bg-slate-950/60 px-4 py-3">
          {CHARACTER_LIST.map((char) => {
            const count = encounters[char.id] ?? 0;
            const isActive = char.id === selected.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => setSelected(char)}
                className={`relative flex shrink-0 flex-col items-center rounded-2xl p-1.5 transition ${
                  isActive
                    ? `bg-slate-800 ring-2 ${char.accentRing}`
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <CharacterAvatar characterId={char.id} size={48} variant="portrait" />
                <span className="mt-1 max-w-[56px] truncate text-[10px] font-bold text-slate-200">
                  {char.name[language].split(' ')[0]}
                </span>
                {count > 0 && (
                  <span className="absolute -top-1 -right-1 rounded-full bg-indigo-500 px-1.5 py-0.2 text-[9px] font-extrabold text-white">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Character Detail Dossier */}
        <div className="no-scrollbar flex-1 overflow-y-auto p-4">
          <div className={`overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-b ${selected.gradientClass}`}>
            <div className="relative h-56 w-full overflow-hidden">
              <CharacterAvatar characterId={selected.id} variant="fullcard" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
              <div className="absolute inset-x-4 bottom-3 flex items-end justify-between">
                <div>
                  <h3 className="text-xl font-extrabold text-white">
                    {selected.name[language]}
                  </h3>
                  <p className={`text-xs font-bold ${selected.badgeText}`}>
                    {selected.role[language]}
                  </p>
                </div>
                <span className="rounded-full border border-white/15 bg-slate-950/80 px-2.5 py-1 text-[10px] font-bold text-slate-200">
                  {selectedCount > 0
                    ? `${t.metTimes} ${selectedCount} ${t.timesUnit}`
                    : t.notMetYet}
                </span>
              </div>
            </div>

            <div className="space-y-3 p-4">
              <div className="inline-block rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                {selected.trait[language]}
              </div>

              <div className="flex items-start gap-2 rounded-2xl bg-slate-950/65 p-3 text-xs italic text-slate-200">
                <Quote className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{selected.catchphrase[language]}</span>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">
                {selected.bio[language]}
              </p>

              <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-extrabold text-amber-300">
                  <Lightbulb className="h-3.5 w-3.5" />
                  {t.strategyTip}
                </div>
                <p className="text-xs leading-relaxed text-amber-100/90">
                  {selected.tip[language]}
                </p>
              </div>
            </div>
          </div>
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
