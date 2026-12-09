import crypto from 'node:crypto';
import express, { type Request, type Response, type Router } from 'express';
import {
  isValidTikTokUsername,
  type LiveBridgeAdapter,
  sanitizeTikTokUsername,
  type TikTokConnectionStatus,
  TikTokLiveBridge,
} from '../services/tiktokLiveBridge.js';

export interface LiveBridgeEvent {
  id: string;
  type: 'gift' | 'like' | 'follow' | 'share' | 'chat';
  username: string;
  giftName?: string;
  coins?: number;
  count?: number;
  likes?: number;
  comment?: string;
  timestamp: string;
}

function normalizeEventType(raw: unknown): LiveBridgeEvent['type'] {
  const val = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (val === 'gift' || val === 'like' || val === 'follow' || val === 'share' || val === 'chat') {
    return val;
  }
  if (val === 'comment' || val === 'message') return 'chat';
  return 'gift';
}

function parsePositiveInt(raw: unknown, fallback = 1): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(100_000, Math.floor(n));
}

export function normalizeIncomingLivePayload(body: Record<string, unknown>): LiveBridgeEvent {
  const type = normalizeEventType(body.type ?? body.event);
  const rawUser = body.username ?? body.uniqueId ?? body.nickname ?? body.user ?? 'Khán giả';
  const username =
    typeof rawUser === 'string' && rawUser.trim().length > 0
      ? rawUser.trim().slice(0, 32)
      : 'Khán giả';

  const rawGift = body.giftName ?? body.gift ?? body.gift_name;
  const giftName =
    typeof rawGift === 'string' && rawGift.trim().length > 0
      ? rawGift.trim().slice(0, 48)
      : undefined;

  const coins =
    body.coins !== undefined || body.diamondCount !== undefined
      ? parsePositiveInt(body.coins ?? body.diamondCount, 1)
      : undefined;

  const count =
    body.count !== undefined || body.repeatCount !== undefined
      ? parsePositiveInt(body.count ?? body.repeatCount, 1)
      : undefined;

  const likes =
    type === 'like'
      ? parsePositiveInt(body.likes ?? body.likeCount ?? body.count, 10)
      : undefined;

  const rawComment = body.comment ?? body.text ?? body.message;
  const comment =
    typeof rawComment === 'string' && rawComment.trim().length > 0
      ? rawComment.trim().slice(0, 140)
      : undefined;

  return {
    id: crypto.randomUUID(),
    type,
    username,
    giftName,
    coins,
    count,
    likes,
    comment,
    timestamp: new Date().toISOString(),
  };
}

export function createLiveRouter(
  bridgeFactory?: (
    onEvent: (ev: LiveBridgeEvent) => void,
    onStatusChange: (status: TikTokConnectionStatus) => void
  ) => LiveBridgeAdapter
): Router {
  const router = express.Router();
  const clients = new Set<Response>();
  const recentEvents: LiveBridgeEvent[] = [];
  let totalEvents = 0;

  const broadcastEvent = (event: LiveBridgeEvent) => {
    totalEvents += 1;
    recentEvents.push(event);
    if (recentEvents.length > 25) {
      recentEvents.shift();
    }
    const payload = `data: ${JSON.stringify(event)}\n\n`;
    for (const client of clients) {
      if (!client.writableEnded) {
        client.write(payload);
      }
    }
  };

  const broadcastStatus = (status: TikTokConnectionStatus) => {
    const payload = `event: status\ndata: ${JSON.stringify(status)}\n\n`;
    for (const client of clients) {
      if (!client.writableEnded) {
        client.write(payload);
      }
    }
  };

  const bridge: LiveBridgeAdapter = bridgeFactory
    ? bridgeFactory(broadcastEvent, broadcastStatus)
    : new TikTokLiveBridge(broadcastEvent, broadcastStatus);

  router.get('/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    res.write(
      `event: connected\ndata: ${JSON.stringify({
        ok: true,
        timestamp: new Date().toISOString(),
        tiktok: bridge.getStatus(),
      })}\n\n`
    );

    clients.add(res);

    const keepAlive = setInterval(() => {
      if (!res.writableEnded) {
        res.write(': ping\n\n');
      }
    }, 20_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      clients.delete(res);
    });
  });

  router.post('/connect', async (req: Request, res: Response) => {
    const rawUsername =
      req.body && typeof req.body === 'object' && typeof (req.body as { username?: unknown }).username === 'string'
        ? (req.body as { username: string }).username
        : '';
    const cleaned = sanitizeTikTokUsername(rawUsername);
    if (!isValidTikTokUsername(cleaned)) {
      res.status(400).json({
        ok: false,
        error: 'Tên kênh TikTok không hợp lệ (2-32 ký tự chữ, số, dấu chấm hoặc _)',
        tiktok: bridge.getStatus(),
      });
      return;
    }

    const result = await bridge.connect(cleaned);
    if (result.status === 'error') {
      res.status(502).json({
        ok: false,
        error: result.errorMessage ?? 'Không thể kết nối phòng LIVE TikTok',
        tiktok: result,
      });
      return;
    }

    res.json({
      ok: true,
      tiktok: result,
    });
  });

  router.post('/disconnect', (_req: Request, res: Response) => {
    const status = bridge.disconnect();
    res.json({
      ok: true,
      tiktok: status,
    });
  });

  router.post('/event', (req: Request, res: Response) => {
    const requiredSecret = process.env.LIVE_WEBHOOK_SECRET;
    if (requiredSecret && requiredSecret.trim().length > 0) {
      const provided = req.headers['x-live-secret'] ?? req.query.secret;
      if (provided !== requiredSecret) {
        res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid live webhook secret' } });
        return;
      }
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};

    const event = normalizeIncomingLivePayload(body);
    broadcastEvent(event);

    res.status(202).json({
      ok: true,
      event,
      listeners: clients.size,
    });
  });

  router.get('/status', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      connectedClients: clients.size,
      totalEvents,
      recentEventsCount: recentEvents.length,
      recentEvents: recentEvents.slice(-5),
      tiktok: bridge.getStatus(),
    });
  });

  return router;
}
