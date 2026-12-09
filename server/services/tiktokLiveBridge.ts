import crypto from 'node:crypto';
import type { EventEmitter } from 'node:events';
import {
  ControlEvent,
  TikTokLiveConnection,
  type WebcastChatMessage,
  WebcastEvent,
  type WebcastGiftMessage,
  type WebcastLikeMessage,
  type WebcastRoomUserSeqMessage,
  type WebcastSocialMessage,
} from 'tiktok-live-connector';
import type { LiveBridgeEvent } from '../routes/liveRoutes.js';

type LiveConnectionHandle = TikTokLiveConnection & EventEmitter;

export interface TikTokConnectionStatus {
  status: 'idle' | 'connecting' | 'connected' | 'error';
  username: string | null;
  roomId: string | null;
  viewerCount: number;
  errorMessage: string | null;
  connectedAt: string | null;
}

export interface LiveBridgeAdapter {
  getStatus(): TikTokConnectionStatus;
  connect(rawUsername: string): Promise<TikTokConnectionStatus>;
  disconnect(): TikTokConnectionStatus;
}

function extractUsername(user?: { displayId?: string; nickname?: string }): string {
  const raw = user?.displayId || user?.nickname || 'Khán giả';
  return raw.trim().slice(0, 32) || 'Khán giả';
}

export function sanitizeTikTokUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '');
}

export function isValidTikTokUsername(username: string): boolean {
  return /^[a-zA-Z0-9._]{2,32}$/.test(username);
}

export class TikTokLiveBridge implements LiveBridgeAdapter {
  private connection: LiveConnectionHandle | null = null;
  private status: TikTokConnectionStatus = {
    status: 'idle',
    username: null,
    roomId: null,
    viewerCount: 0,
    errorMessage: null,
    connectedAt: null,
  };

  constructor(
    private readonly onEvent: (ev: LiveBridgeEvent) => void,
    private readonly onStatusChange?: (status: TikTokConnectionStatus) => void
  ) {}

  public getStatus(): TikTokConnectionStatus {
    return { ...this.status };
  }

  private setStatus(patch: Partial<TikTokConnectionStatus>): TikTokConnectionStatus {
    this.status = {
      ...this.status,
      ...patch,
    };
    const snapshot = this.getStatus();
    this.onStatusChange?.(snapshot);
    return snapshot;
  }

  public disconnect(): TikTokConnectionStatus {
    if (this.connection) {
      try {
        this.connection.removeAllListeners();
        void this.connection.disconnect().catch(() => {});
      } catch {
        // Ignore cleanup errors
      }
      this.connection = null;
    }

    return this.setStatus({
      status: 'idle',
      roomId: null,
      viewerCount: 0,
      errorMessage: null,
      connectedAt: null,
    });
  }

  public async connect(rawUsername: string): Promise<TikTokConnectionStatus> {
    const username = sanitizeTikTokUsername(rawUsername);
    if (!isValidTikTokUsername(username)) {
      return this.setStatus({
        status: 'error',
        username: username || null,
        errorMessage: 'Tên kênh TikTok không hợp lệ (2-32 ký tự chữ, số, dấu chấm hoặc _)',
      });
    }

    if (this.connection) {
      try {
        this.connection.removeAllListeners();
        void this.connection.disconnect().catch(() => {});
      } catch {
        // Ignore
      }
      this.connection = null;
    }

    this.setStatus({
      status: 'connecting',
      username,
      roomId: null,
      viewerCount: 0,
      errorMessage: null,
      connectedAt: null,
    });

    const conn = new TikTokLiveConnection(username, {
      processInitialData: false,
      enableExtendedGiftInfo: true,
    }) as LiveConnectionHandle;
    this.connection = conn;

    conn.on(WebcastEvent.CHAT, (data: WebcastChatMessage) => {
      this.onEvent({
        id: crypto.randomUUID(),
        type: 'chat',
        username: extractUsername(data.user),
        comment: (data.content ?? '').slice(0, 140),
        timestamp: new Date().toISOString(),
      });
    });

    conn.on(WebcastEvent.GIFT, (data: WebcastGiftMessage) => {
      const giftType = data.gift?.type ?? 0;
      const repeatEnd = Number(data.repeatEnd ?? 0);
      // Skip intermediate combo ticks for streakable gifts until combo ends
      if (giftType === 1 && repeatEnd === 0) {
        return;
      }

      const extendedName =
        data.extendedGiftInfo && typeof data.extendedGiftInfo.name === 'string'
          ? data.extendedGiftInfo.name
          : undefined;
      const extendedCoins =
        data.extendedGiftInfo && typeof data.extendedGiftInfo.diamond_count === 'number'
          ? data.extendedGiftInfo.diamond_count
          : undefined;

      this.onEvent({
        id: crypto.randomUUID(),
        type: 'gift',
        username: extractUsername(data.user),
        giftName: (data.gift?.name || extendedName || 'Gift').slice(0, 48),
        coins: Math.max(1, data.gift?.diamondCount ?? extendedCoins ?? 1),
        count: Math.max(1, data.repeatCount || data.comboCount || 1),
        timestamp: new Date().toISOString(),
      });
    });

    conn.on(WebcastEvent.LIKE, (data: WebcastLikeMessage) => {
      this.onEvent({
        id: crypto.randomUUID(),
        type: 'like',
        username: extractUsername(data.user),
        likes: Math.max(1, data.count || 1),
        timestamp: new Date().toISOString(),
      });
    });

    conn.on(WebcastEvent.FOLLOW, (data: WebcastSocialMessage) => {
      this.onEvent({
        id: crypto.randomUUID(),
        type: 'follow',
        username: extractUsername(data.user),
        timestamp: new Date().toISOString(),
      });
    });

    conn.on(WebcastEvent.SHARE, (data: WebcastSocialMessage) => {
      this.onEvent({
        id: crypto.randomUUID(),
        type: 'share',
        username: extractUsername(data.user),
        timestamp: new Date().toISOString(),
      });
    });

    conn.on(WebcastEvent.ROOM_USER, (data: WebcastRoomUserSeqMessage) => {
      const total = Number(data.total);
      if (Number.isFinite(total) && total >= 0 && this.connection === conn) {
        this.setStatus({ viewerCount: total });
      }
    });

    conn.on(WebcastEvent.STREAM_END, () => {
      if (this.connection !== conn) return;
      this.disconnect();
    });

    conn.on(ControlEvent.DISCONNECTED, () => {
      if (this.connection !== conn) return;
      this.connection = null;
      if (this.status.status === 'connected') {
        this.setStatus({
          status: 'idle',
          roomId: null,
          viewerCount: 0,
        });
      }
    });

    conn.on(ControlEvent.ERROR, (err: unknown) => {
      if (this.connection !== conn) return;
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối Webcast TikTok';
      this.setStatus({
        errorMessage: msg,
      });
    });

    try {
      const state = await conn.connect();
      if (this.connection !== conn) {
        try {
          void conn.disconnect().catch(() => {});
        } catch {
          // Ignore
        }
        return this.getStatus();
      }
      return this.setStatus({
        status: 'connected',
        username,
        roomId: state.roomId || null,
        errorMessage: null,
        connectedAt: new Date().toISOString(),
      });
    } catch (err) {
      if (this.connection === conn) {
        this.connection = null;
      }
      try {
        conn.removeAllListeners();
        void conn.disconnect().catch(() => {});
      } catch {
        // Ignore
      }
      const rawMsg = err instanceof Error ? err.message : String(err);
      const friendly =
        rawMsg.toLowerCase().includes('offline') || rawMsg.toLowerCase().includes('not found')
          ? `Không kết nối được @${username} (kênh chưa bật LIVE hoặc sai @username)`
          : `Không kết nối được @${username}: ${rawMsg}`;

      return this.setStatus({
        status: 'error',
        username,
        roomId: null,
        viewerCount: 0,
        errorMessage: friendly,
        connectedAt: null,
      });
    }
  }
}
