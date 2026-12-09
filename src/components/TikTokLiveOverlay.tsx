import { useState } from 'react';
import { ChevronDown, ChevronUp, Crown, Flame, Gift, Heart, ShieldAlert, WifiOff } from 'lucide-react';
import { Language } from '../engine/types';
import { LIVE_GIFT_RULES, LiveSessionState } from '../live/liveEngine';

export function LiveSafeZoneGuides({
  showSafeZones,
  language,
}: {
  showSafeZones: boolean;
  language: Language;
}) {
  if (!showSafeZones) return null;
  const isVi = language === 'vi';

  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between">
      <div className="flex h-[10%] items-end justify-center border-b-2 border-dashed border-rose-400/75 bg-rose-950/15 pb-1 text-[9px] font-black tracking-wider text-rose-200 uppercase">
        {isVi ? '▲ VÙNG UI TIKTOK TRÊN' : '▲ TIKTOK TOP UI'}
      </div>
      <div className="flex h-[22%] items-start justify-center border-t-2 border-dashed border-rose-400/75 bg-rose-950/15 pt-1 text-[9px] font-black tracking-wider text-rose-200 uppercase">
        <span className="inline-flex items-center gap-1">
          <ShieldAlert className="h-3 w-3" />
          {isVi ? '▼ VÙNG CHAT & QUÀ TIKTOK' : '▼ TIKTOK CHAT & GIFT ZONE'}
        </span>
      </div>
    </div>
  );
}

export function LiveBattleHeader({
  session,
  language,
}: {
  session: LiveSessionState;
  language: Language;
}) {
  const isVi = language === 'vi';
  const [showGiftRules, setShowGiftRules] = useState(false);
  const totalBattle = session.savePoints + session.trollPoints;
  const savePct =
    totalBattle === 0
      ? 50
      : Math.max(8, Math.min(92, Math.round((session.savePoints / totalBattle) * 100)));

  const saveGifts = [
    LIVE_GIFT_RULES.rose,
    LIVE_GIFT_RULES.ice_cream,
    LIVE_GIFT_RULES.sunglasses,
    LIVE_GIFT_RULES.money_gun,
  ];
  const trollGifts = [
    LIVE_GIFT_RULES.tiktok,
    LIVE_GIFT_RULES.panda,
    LIVE_GIFT_RULES.hat,
    LIVE_GIFT_RULES.galaxy,
  ];

  return (
    <div className="pointer-events-none flex flex-col gap-1">
      {/* Phe Cứu vs Phe Hành Tug-of-War Bar */}
      <div className="rounded-2xl border border-white/75 bg-slate-950/78 px-2 py-1 text-white shadow-lg backdrop-blur-md">
        <div className="flex items-center justify-between text-[10px] font-black">
          <span className="flex items-center gap-1 text-emerald-300">
            🟢 {isVi ? 'CỨU' : 'SAVE'} ({session.savePoints})
          </span>
          <span className="flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.2 text-[9px] font-black">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-white" />
            LIVE
          </span>
          <span className="flex items-center gap-1 text-rose-300">
            ({session.trollPoints}) {isVi ? 'HÀNH' : 'TROLL'} 🔴
          </span>
        </div>

        <div className="mt-1 flex h-1.5 w-full overflow-hidden rounded-full bg-rose-500">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-300"
            style={{ width: `${savePct}%` }}
          />
        </div>

        {(session.topSaver || session.topTroller) && (
          <div className="mt-0.5 flex items-center justify-between text-[8.5px] font-bold">
            <span className="flex items-center gap-1 truncate text-emerald-200">
              <Crown className="h-2.5 w-2.5 text-amber-300" />
              {session.topSaver ? `@${session.topSaver.username}` : '—'}
            </span>
            <span className="flex items-center gap-1 truncate text-rose-200">
              <Flame className="h-2.5 w-2.5 text-orange-400" />
              {session.topTroller ? `@${session.topTroller.username}` : '—'}
            </span>
          </div>
        )}
      </div>

      {/* Collapsible Single-Line Gift Rules Pill (Expanded only on tap) */}
      <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-xl border border-white/40 bg-slate-950/72 px-2.5 py-1 text-[9.5px] font-bold text-white shadow backdrop-blur-md">
        <span className="truncate text-slate-200">
          🌹 {isVi ? 'Cứu' : 'Save'} • 🎵 {isVi ? 'Hành' : 'Troll'}
        </span>
        <button
          type="button"
          onClick={() => setShowGiftRules((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2 py-0.5 text-[9.5px] font-black text-amber-200 hover:bg-white/25"
        >
          <Gift className="h-3 w-3" />
          {isVi ? 'Luật quà' : 'Gifts'}
          {showGiftRules ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      {showGiftRules && (
        <div className="pointer-events-auto grid grid-cols-2 gap-1.5 text-[9px] leading-tight">
          <div className="rounded-xl border border-emerald-400/50 bg-emerald-950/88 px-2 py-1 text-white shadow backdrop-blur-md">
            {saveGifts.map((g) => (
              <div key={g.key} className="flex items-center justify-between gap-1 py-[1px]">
                <span className="truncate font-bold">
                  {g.emoji} {g.effectLabel[language]}
                </span>
                <span className="font-mono text-[8px] font-black text-emerald-300">{g.coins}</span>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-rose-400/50 bg-rose-950/88 px-2 py-1 text-white shadow backdrop-blur-md">
            {trollGifts.map((g) => (
              <div key={g.key} className="flex items-center justify-between gap-1 py-[1px]">
                <span className="truncate font-bold">
                  {g.emoji} {g.effectLabel[language]}
                </span>
                <span className="font-mono text-[8px] font-black text-rose-300">{g.coins}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIP Patron Spotlight Banner */}
      {session.vipSpotlight && (
        <div
          className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-3 py-1.5 text-center text-white shadow-2xl animate-bounce ${
            session.vipSpotlight.faction === 'save'
              ? 'border-amber-300 bg-gradient-to-r from-amber-500 to-emerald-600'
              : 'border-rose-300 bg-gradient-to-r from-rose-600 to-purple-700'
          }`}
        >
          <span className="text-base">{session.vipSpotlight.emoji}</span>
          <div className="leading-tight">
            <div className="text-[9px] font-black uppercase">
              @{session.vipSpotlight.username}
            </div>
            <div className="text-[10px] font-black">{session.vipSpotlight.title[language]}</div>
          </div>
        </div>
      )}

      {/* Wifi Outage Warning */}
      {session.wifiOutageTimer > 0 && (
        <div className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-slate-950/90 px-3 py-1 text-[10px] font-black text-amber-300 animate-pulse">
          <WifiOff className="h-3.5 w-3.5" />
          {isVi
            ? `MẤT WIFI! (${Math.ceil(session.wifiOutageTimer)}s)`
            : `WIFI DOWN! (${Math.ceil(session.wifiOutageTimer)}s)`}
        </div>
      )}
    </div>
  );
}

export function LiveCommunityFooter({
  session,
  language,
}: {
  session: LiveSessionState;
  language: Language;
}) {
  const isVi = language === 'vi';
  const likePct = Math.min(100, Math.round((session.likeProgress / session.likeGoal) * 100));
  const hasVotes =
    session.pollVotes['1'] > 0 || session.pollVotes['2'] > 0 || session.pollVotes['3'] > 0;

  return (
    <div className="pointer-events-none flex w-full flex-col items-center gap-1">
      {session.recentAlerts.length > 0 && (
        <div className="flex w-full flex-col items-center gap-1">
          {session.recentAlerts.slice(0, 1).map((al) => (
            <div
              key={al.id}
              className={`max-w-full truncate rounded-full border px-2.5 py-0.5 text-[9.5px] font-black shadow-lg backdrop-blur-md ${
                al.faction === 'save'
                  ? 'border-emerald-300 bg-emerald-600/90 text-white'
                  : al.faction === 'troll'
                    ? 'border-rose-300 bg-rose-600/90 text-white'
                    : 'border-pink-300 bg-pink-600/90 text-white'
              }`}
            >
              {al.text[language]}
            </div>
          ))}
        </div>
      )}

      <div className="w-full rounded-xl border border-white/55 bg-slate-950/75 px-2.5 py-1 text-white shadow backdrop-blur-md">
        <div className="flex items-center justify-between text-[9.5px] font-black">
          <span className="flex items-center gap-1 text-pink-300">
            <Heart className="h-2.5 w-2.5 fill-current" />
            {session.likeProgress}/{session.likeGoal}
          </span>
          {hasVotes ? (
            <span className="text-[9px] text-slate-300">
              [1]: {session.pollVotes['1']} • [2]: {session.pollVotes['2']} • [3]:{' '}
              {session.pollVotes['3']}
            </span>
          ) : (
            <span className="text-[9px] text-slate-300">
              ❤️ {isVi ? 'Tim tiếp sức' : 'Tap likes to buff'}
            </span>
          )}
        </div>
        <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pink-500 to-rose-400 transition-all duration-200"
            style={{ width: `${likePct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
