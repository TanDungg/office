import { Language } from '../engine/types';
import { STATION_LIST, WORLD_HALF_D, WORLD_HALF_W } from '../game3d/officeLayout';
import { OfficeSimState, StationId } from '../game3d/types';

interface OfficeMiniMapProps {
  sim: OfficeSimState;
  language: Language;
  onSelectStation: (stationId: StationId) => void;
}

function toMapPct(x: number, z: number): { left: string; top: string } {
  const leftPct = Math.max(6, Math.min(94, ((x + WORLD_HALF_W) / (2 * WORLD_HALF_W)) * 100));
  const topPct = Math.max(8, Math.min(92, ((z + WORLD_HALF_D) / (2 * WORLD_HALF_D)) * 100));
  return { left: `${leftPct}%`, top: `${topPct}%` };
}

export function OfficeMiniMap({ sim, language, onSelectStation }: OfficeMiniMapProps) {
  const taskStations = new Set(sim.activeTasks.map((t) => t.stationId));
  const bossNpc = sim.npcs.find((n) => n.isBoss);
  const playerPos = toMapPct(sim.player.x, sim.player.z);

  return (
    <div className="pointer-events-auto hidden w-56 flex-col items-end sm:flex">
      <div className="relative h-24 w-36 overflow-hidden rounded-2xl border border-white/90 bg-white/92 shadow-lg backdrop-blur-xl">
        {/* Grid lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <span className="pointer-events-none absolute top-1 left-1.5 text-[8px] font-black tracking-wider text-slate-500 uppercase">
          RADAR
        </span>

        {/* Interactive Stations */}
        {STATION_LIST.map((st) => {
          const pos = toMapPct(st.x, st.z);
          const hasTask = taskStations.has(st.id);
          const dotColor = hasTask
            ? 'bg-amber-400 ring-2 ring-amber-300/60 animate-pulse'
            : st.id === 'coffee_bar'
              ? 'bg-amber-600/80'
              : st.id === 'snack_fridge'
                ? 'bg-violet-500/80'
                : st.id === 'my_desk'
                  ? 'bg-sky-500/70'
                  : 'bg-slate-500/70';

          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onSelectStation(st.id)}
              title={st.label[language]}
              style={{ left: pos.left, top: pos.top }}
              className={`absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition hover:scale-150 ${dotColor}`}
            />
          );
        })}

        {/* Boss Minh */}
        {bossNpc && (
          <div
            title="Sếp Minh"
            style={toMapPct(bossNpc.x, bossNpc.z)}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          >
            {bossNpc.alertState !== 'calm' && (
              <span className="absolute -inset-1.5 animate-ping rounded-full bg-rose-500/75" />
            )}
            <span className="relative block h-3 w-3 rounded-full border border-white bg-rose-500 shadow" />
          </div>
        )}

        {/* Player */}
        <div
          title={language === 'vi' ? 'Bạn' : 'You'}
          style={playerPos}
          className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
        />
      </div>
    </div>
  );
}
