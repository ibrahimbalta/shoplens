export const PRICE_TRACKER_STORAGE_KEY = 'shoplensPriceHistory';
export const MAX_TRACKED_URLS = 100;

export interface PriceSnapshot {
  urlKey: string;
  title: string;
  price: number;
  currency: string;
  recordedAt: string;
}

export interface PriceDelta {
  previousPrice: number;
  previousDate: string;
  currency: string;
  diffAmount: number;
  diffPct: number;
  direction: 'UP' | 'DOWN' | 'SAME';
}

export function normalizeProductUrlKey(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    return `${u.hostname.toLowerCase()}${u.pathname.replace(/\/+$/, '')}`;
  } catch {
    return rawUrl.split('?')[0]!.split('#')[0]!.toLowerCase();
  }
}

export function computePriceDelta(
  history: Record<string, PriceSnapshot>,
  pageUrl: string,
  currentPrice: number | null,
  currency: string,
): PriceDelta | null {
  if (currentPrice === null || !Number.isFinite(currentPrice) || currentPrice <= 0) return null;
  const key = normalizeProductUrlKey(pageUrl);
  const prev = history[key];
  if (!prev || prev.currency.toUpperCase() !== currency.toUpperCase() || prev.price <= 0) {
    return null;
  }
  const diffAmount = Number((currentPrice - prev.price).toFixed(2));
  const diffPct = Math.round(((currentPrice - prev.price) / prev.price) * 100);
  const direction: PriceDelta['direction'] =
    Math.abs(diffAmount) < 0.01 ? 'SAME' : diffAmount > 0 ? 'UP' : 'DOWN';

  return {
    previousPrice: prev.price,
    previousDate: prev.recordedAt,
    currency: prev.currency,
    diffAmount,
    diffPct,
    direction,
  };
}

export function recordPriceSnapshot(
  history: Record<string, PriceSnapshot>,
  pageUrl: string,
  title: string,
  currentPrice: number | null,
  currency: string,
  nowIso: string = new Date().toISOString(),
): Record<string, PriceSnapshot> {
  if (currentPrice === null || !Number.isFinite(currentPrice) || currentPrice <= 0) {
    return history;
  }
  const key = normalizeProductUrlKey(pageUrl);
  const next: Record<string, PriceSnapshot> = {
    ...history,
    [key]: {
      urlKey: key,
      title: title.slice(0, 120),
      price: currentPrice,
      currency: currency.toUpperCase(),
      recordedAt: nowIso,
    },
  };

  const entries = Object.values(next);
  if (entries.length > MAX_TRACKED_URLS) {
    entries.sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt));
    const trimmed: Record<string, PriceSnapshot> = {};
    for (const item of entries.slice(0, MAX_TRACKED_URLS)) {
      trimmed[item.urlKey] = item;
    }
    return trimmed;
  }
  return next;
}

export async function loadPriceHistory(): Promise<Record<string, PriceSnapshot>> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return {};
  const res = await chrome.storage.local.get([PRICE_TRACKER_STORAGE_KEY]);
  const raw = res?.[PRICE_TRACKER_STORAGE_KEY];
  return raw && typeof raw === 'object' ? (raw as Record<string, PriceSnapshot>) : {};
}

export async function savePriceHistory(history: Record<string, PriceSnapshot>): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
  await chrome.storage.local.set({ [PRICE_TRACKER_STORAGE_KEY]: history });
}
