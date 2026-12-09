import { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Eye,
  EyeOff,
  Heart,
  Link2,
  Loader2,
  Radio,
  RotateCcw,
  Share2,
  Unplug,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Language } from '../engine/types';
import {
  LIVE_GIFT_RULES,
  LiveIncomingEvent,
  LiveSessionState,
  TikTokLiveStatus,
} from '../live/liveEngine';

interface LiveControlDockProps {
  session: LiveSessionState;
  tiktokStatus: TikTokLiveStatus;
  language: Language;
  bridgeConnected: boolean;
  showSafeZones: boolean;
  autoDemoCrowd: boolean;
  onConnectTikTok: (username: string) => Promise<void>;
  onDisconnectTikTok: () => Promise<void>;
  onTriggerEvent: (event: LiveIncomingEvent) => void;
  onToggleSafeZones: () => void;
  onToggleAutoDemo: () => void;
  onResetLiveSession: () => void;
  onExitLiveMode: () => void;
}

const TIKTOK_USER_STORAGE_KEY = 'office_survivor_tiktok_user_v1';
const DEMO_USERS = ['minh_99', 'thao_ke_toan', 'huy_dev', 'linh_cute', 'boss_fan', 'khach_vip'];

function pickRandomUser(): string {
  return DEMO_USERS[Math.floor(Math.random() * DEMO_USERS.length)];
}

function loadSavedUsername(): string {
  try {
    return window.localStorage.getItem(TIKTOK_USER_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function LiveControlDock({
  session,
  tiktokStatus,
  language,
  bridgeConnected,
  showSafeZones,
  autoDemoCrowd,
  onConnectTikTok,
  onDisconnectTikTok,
  onTriggerEvent,
  onToggleSafeZones,
  onToggleAutoDemo,
  onResetLiveSession,
  onExitLiveMode,
}: LiveControlDockProps) {
  const isVi = language === 'vi';
  const [copied, setCopied] = useState(false);
  const [usernameInput, setUsernameInput] = useState(() => loadSavedUsername());

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin.replace(':5173', ':4000')}/api/live/event`
      : 'http://localhost:4000/api/live/event';

  const copyWebhook = () => {
    try {
      void navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleConnect = async () => {
    const cleaned = usernameInput.trim().replace(/^@+/, '');
    if (!cleaned) return;
    try {
      window.localStorage.setItem(TIKTOK_USER_STORAGE_KEY, cleaned);
    } catch {
      // Ignore
    }
    await onConnectTikTok(cleaned);
  };

  const isConnecting = tiktokStatus.status === 'connecting';
  const isConnected = tiktokStatus.status === 'connected';

  return (
    <aside className="flex w-full max-w-[360px] flex-col gap-2.5 rounded-3xl border border-zinc-700 bg-zinc-900/95 p-3.5 text-slate-100 shadow-2xl">
      {/* Studio Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-600 text-white">
            <Radio className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-black text-white">
              {isVi ? 'Bảng Điều Khiển TikTok LIVE' : 'TikTok LIVE Studio Deck'}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold">
              <span
                className={`h-2 w-2 rounded-full ${
                  bridgeConnected ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span className={bridgeConnected ? 'text-emerald-300' : 'text-amber-300'}>
                {bridgeConnected
                  ? isVi
                    ? 'Backend Bridge Sẵn Sàng'
                    : 'SSE Bridge Ready'
                  : isVi
                    ? 'Chưa bật Backend (npm run dev:all)'
                    : 'Offline (Start Backend)'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onExitLiveMode}
          title={isVi ? 'Thoát chế độ LIVE' : 'Exit LIVE Mode'}
          className="rounded-xl bg-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-700 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Direct TikTok LIVE @username Connector */}
      <div className="rounded-2xl border border-indigo-500/40 bg-indigo-950/35 p-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-black text-indigo-200 uppercase">
          <span className="flex items-center gap-1">
            <Link2 className="h-3 w-3 text-sky-400" />
            {isVi ? 'Kết nối trực tiếp TikTok LIVE' : 'Direct TikTok Connect'}
          </span>
          {isConnected && (
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Users className="h-3 w-3" />
              {tiktokStatus.viewerCount}
            </span>
          )}
        </div>

        {isConnected ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-black text-emerald-200">
                🟢 @{tiktokStatus.username}
              </div>
              <div className="text-[10px] text-emerald-300/80">
                {isVi ? 'Đang nhận Quà, Tim & Chat thật' : 'Streaming real Gifts, Likes & Chat'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onDisconnectTikTok()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[10px] font-black text-white hover:bg-rose-500"
            >
              <Unplug className="h-3 w-3" />
              {isVi ? 'Ngắt' : 'Disconnect'}
            </button>
          </div>
        ) : (
          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs font-bold text-zinc-400">
                @
              </span>
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleConnect();
                }}
                placeholder={isVi ? 'username_kenh_cua_ban' : 'your_tiktok_handle'}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-1.5 pr-2 pl-6 text-xs font-bold text-white outline-none focus:border-sky-400"
              />
            </div>
            <button
              type="button"
              disabled={isConnecting || !usernameInput.trim()}
              onClick={() => void handleConnect()}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-black text-white hover:bg-rose-500 disabled:opacity-50"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {isVi ? 'Đang nối...' : 'Joining...'}
                </>
              ) : isVi ? (
                'Kết nối'
              ) : (
                'Connect'
              )}
            </button>
          </div>
        )}

        {tiktokStatus.status === 'error' && tiktokStatus.errorMessage && (
          <div className="mt-1.5 rounded-lg border border-rose-500/40 bg-rose-950/60 px-2 py-1 text-[10px] font-bold text-rose-200">
            {tiktokStatus.errorMessage}
          </div>
        )}
      </div>

      {/* Live Quick Stats */}
      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-1.5">
          <div className="text-[9px] text-zinc-400">{isVi ? 'Tổng Tim' : 'Likes'}</div>
          <div className="font-black text-pink-400">{session.totalLikes}</div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-1.5">
          <div className="text-[9px] text-zinc-400">{isVi ? 'Quà Cứu' : 'Save'}</div>
          <div className="font-black text-emerald-400">{session.savePoints}</div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-1.5">
          <div className="text-[9px] text-zinc-400">{isVi ? 'Quà Hành' : 'Troll'}</div>
          <div className="font-black text-rose-400">{session.trollPoints}</div>
        </div>
      </div>

      {/* Auto-Demo Audience + Safe Zone Toggles */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onToggleAutoDemo}
          className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-extrabold transition ${
            autoDemoCrowd
              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
              : 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
          }`}
        >
          <Bot className="h-3.5 w-3.5" />
          {autoDemoCrowd
            ? isVi
              ? 'Đang giả lập AI...'
              : 'Auto Crowd ON'
            : isVi
              ? 'Chạy Khán Giả Ảo'
              : 'Auto Demo Crowd'}
        </button>

        <button
          type="button"
          onClick={onToggleSafeZones}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 py-2 text-[11px] font-extrabold text-zinc-200 hover:bg-zinc-700"
        >
          {showSafeZones ? <Eye className="h-3.5 w-3.5 text-sky-400" /> : <EyeOff className="h-3.5 w-3.5" />}
          {showSafeZones ? 'Safe Zone: ON' : 'Safe Zone: OFF'}
        </button>
      </div>

      {/* Free Interactions Test Bar */}
      <div className="space-y-1">
        <div className="text-[10px] font-black tracking-wide text-zinc-400 uppercase">
          {isVi ? 'Test Tương Tác Miễn Phí' : 'Free Interactions'}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onTriggerEvent({ type: 'like', username: pickRandomUser(), likes: 25 })}
            className="flex items-center justify-center gap-1 rounded-xl border border-pink-500/40 bg-pink-500/15 py-1.5 text-[11px] font-bold text-pink-200 hover:bg-pink-500/25"
          >
            <Heart className="h-3 w-3" /> +25 Tim
          </button>
          <button
            type="button"
            onClick={() => onTriggerEvent({ type: 'follow', username: pickRandomUser() })}
            className="flex items-center justify-center gap-1 rounded-xl border border-sky-500/40 bg-sky-500/15 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25"
          >
            <UserPlus className="h-3 w-3" /> Follow
          </button>
          <button
            type="button"
            onClick={() => onTriggerEvent({ type: 'share', username: pickRandomUser() })}
            className="flex items-center justify-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Share2 className="h-3 w-3" /> Share
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['1', '2', '3'] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onTriggerEvent({ type: 'chat', username: pickRandomUser(), comment: opt })}
              className="rounded-xl border border-zinc-700 bg-zinc-800 py-1 text-[10px] font-bold text-zinc-200 hover:bg-zinc-700"
            >
              💬 Vote [{opt}]
            </button>
          ))}
        </div>
      </div>

      {/* Gift Simulator: Phe Cứu vs Phe Hành */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <div className="text-[10px] font-black text-emerald-400 uppercase">
            🟢 {isVi ? 'Phe Cứu' : 'Save Team'}
          </div>
          {(['rose', 'ice_cream', 'sunglasses', 'money_gun'] as const).map((key) => {
            const g = LIVE_GIFT_RULES[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  onTriggerEvent({
                    type: 'gift',
                    username: pickRandomUser(),
                    giftName: g.name.en,
                    coins: g.coins,
                    count: 1,
                  })
                }
                className="flex w-full items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-950/50 px-2 py-1.5 text-left text-[10px] font-bold text-emerald-100 hover:bg-emerald-900/60"
              >
                <span className="truncate">
                  {g.emoji} {g.name[language]}
                </span>
                <span className="font-mono text-[9px] text-emerald-300">{g.coins}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="text-[10px] font-black text-rose-400 uppercase">
            🔴 {isVi ? 'Phe Hành' : 'Troll Team'}
          </div>
          {(['tiktok', 'panda', 'hat', 'galaxy'] as const).map((key) => {
            const g = LIVE_GIFT_RULES[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  onTriggerEvent({
                    type: 'gift',
                    username: pickRandomUser(),
                    giftName: g.name.en,
                    coins: g.coins,
                    count: 1,
                  })
                }
                className="flex w-full items-center justify-between rounded-xl border border-rose-500/35 bg-rose-950/50 px-2 py-1.5 text-left text-[10px] font-bold text-rose-100 hover:bg-rose-900/60"
              >
                <span className="truncate">
                  {g.emoji} {g.name[language]}
                </span>
                <span className="font-mono text-[9px] text-rose-300">{g.coins}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fallback TikFinity / OBS Webhook Setup Box */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-2 text-[10px]">
        <div className="flex items-center justify-between font-bold text-zinc-400">
          <span>Webhook dự phòng (TikFinity)</span>
          <button
            type="button"
            onClick={copyWebhook}
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2 py-0.5 text-[9px] text-sky-300 hover:bg-zinc-700"
          >
            {copied ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <div className="mt-1 truncate rounded bg-zinc-900 px-2 py-1 font-mono text-[9px] text-sky-300">
          {webhookUrl}
        </div>
      </div>

      <button
        type="button"
        onClick={onResetLiveSession}
        className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 py-1.5 text-[11px] font-bold text-zinc-300 hover:bg-zinc-800 hover:text-white"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {isVi ? 'Reset Bảng Điểm LIVE' : 'Reset LIVE Scoreboard'}
      </button>
    </aside>
  );
}
