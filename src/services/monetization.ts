/**
 * Monetization abstraction layer.
 * Syncs server-verified Google Play entitlements alongside rewarded revive hooks.
 */

let ownedEntitlements = new Set<string>();

export interface RewardResult {
  rewarded: boolean;
}

export function setServerEntitlements(entitlementIds: string[]): void {
  ownedEntitlements = new Set(entitlementIds);
}

export function getServerEntitlements(): string[] {
  return Array.from(ownedEntitlements);
}

export function isAdsRemoved(): boolean {
  return ownedEntitlements.has('remove_ads') || ownedEntitlements.has('bundle_all');
}

export async function requestRewardedRevive(): Promise<RewardResult> {
  // Ad-free VIP entitlement grants instant revive without watching an ad
  if (isAdsRemoved()) {
    return { rewarded: true };
  }
  return { rewarded: true };
}
