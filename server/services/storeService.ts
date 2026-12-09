import crypto from 'node:crypto';
import type { AppConfig } from '../config/env.js';
import type { GameRepository } from '../repositories/GameRepository.js';
import { STORE_CATALOG, type StoreProduct } from '../types/domain.js';
import { sha256Hex } from '../utils/crypto.js';
import { AppError } from '../utils/errors.js';

interface GoogleServiceAccount {
  client_email: string;
  private_key: string;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

async function fetchGoogleAccessToken(sa: GoogleServiceAccount): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud: 'https://oauth2.googleapis.com/token',
      exp: nowSec + 3600,
      iat: nowSec,
    })
  );

  const signingInput = `${header}.${claimSet}`;
  const signature = crypto
    .createSign('RSA-SHA256')
    .update(signingInput)
    .sign(sa.private_key);
  const assertion = `${signingInput}.${base64UrlEncode(signature)}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!res.ok) {
    throw new AppError(502, 'GOOGLE_AUTH_FAILED', 'Unable to obtain Google Play API access token');
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new AppError(502, 'GOOGLE_AUTH_FAILED', 'Google OAuth response missing access_token');
  }
  return data.access_token;
}

export class StoreService {
  constructor(
    private readonly repo: GameRepository,
    private readonly config: AppConfig
  ) {}

  getCatalog(): StoreProduct[] {
    return Object.values(STORE_CATALOG);
  }

  async getEntitlements(userId: string): Promise<string[]> {
    return this.repo.listUserEntitlements(userId);
  }

  async verifyPurchase(
    userId: string,
    input: {
      platform: 'google_play' | 'web';
      productId: StoreProduct['id'];
      purchaseToken: string;
      orderId?: string;
    }
  ): Promise<{
    ok: true;
    idempotent: boolean;
    entitlements: string[];
    receiptId: string;
  }> {
    const product = STORE_CATALOG[input.productId];
    if (!product) {
      throw new AppError(400, 'INVALID_PRODUCT', `Unknown productId: ${input.productId}`);
    }

    const tokenHash = sha256Hex(`${input.platform}:${input.purchaseToken}`);
    const existing = await this.repo.findReceiptByTokenHash(tokenHash);
    if (existing) {
      if (existing.userId !== userId) {
        throw new AppError(
          409,
          'RECEIPT_ALREADY_CLAIMED',
          'Purchase receipt is already linked to another account'
        );
      }
      const entitlements = await this.repo.listUserEntitlements(userId);
      return { ok: true, idempotent: true, entitlements, receiptId: existing.id };
    }

    let verificationPayload: Record<string, unknown>;
    let resolvedOrderId = input.orderId ?? null;

    if (input.platform === 'google_play' && this.config.googlePlayVerifyMode === 'google_api') {
      if (!this.config.googlePlayServiceAccountJson) {
        throw new AppError(
          500,
          'IAP_CONFIG_ERROR',
          'Google Play service account credentials are not configured'
        );
      }
      const sa = JSON.parse(this.config.googlePlayServiceAccountJson) as GoogleServiceAccount;
      const googleToken = await fetchGoogleAccessToken(sa);
      const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
        this.config.googlePlayPackageName
      )}/purchases/products/${encodeURIComponent(input.productId)}/tokens/${encodeURIComponent(
        input.purchaseToken
      )}`;

      const gpRes = await fetch(url, {
        headers: { Authorization: `Bearer ${googleToken}` },
      });
      const gpBody = (await gpRes.json().catch(() => ({}))) as {
        purchaseState?: number;
        orderId?: string;
      };

      if (!gpRes.ok || gpBody.purchaseState !== 0) {
        throw new AppError(
          400,
          'INVALID_PURCHASE_TOKEN',
          'Google Play purchase verification failed',
          gpBody
        );
      }
      resolvedOrderId = gpBody.orderId ?? resolvedOrderId;
      verificationPayload = gpBody as Record<string, unknown>;
    } else {
      // Sandbox / local verification validation
      if (input.purchaseToken.length < 12 || input.purchaseToken.startsWith('invalid_')) {
        throw new AppError(400, 'INVALID_PURCHASE_TOKEN', 'Invalid purchase token format');
      }
      verificationPayload = {
        mode: 'sandbox',
        packageName: this.config.googlePlayPackageName,
        purchaseState: 0,
      };
    }

    const receiptId = crypto.randomUUID();
    const entitlements = await this.repo.recordReceiptAndGrantEntitlements({
      receiptId,
      userId,
      platform: input.platform,
      productId: input.productId,
      purchaseTokenHash: tokenHash,
      orderId: resolvedOrderId,
      status: 'verified',
      rawPayload: verificationPayload,
      grantProductIds: product.grants,
    });

    return { ok: true, idempotent: false, entitlements, receiptId };
  }
}
