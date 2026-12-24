import { describe, expect, it } from 'vitest';
import {
  computePriceDelta,
  normalizeProductUrlKey,
  recordPriceSnapshot,
} from './price-tracker';

describe('local price tracker', () => {
  it('normalizes URL by stripping query/hash and trailing slash', () => {
    expect(
      normalizeProductUrlKey('https://www.trendyol.com/brand/item-p-123/?boutiqueId=99#reviews'),
    ).toBe('www.trendyol.com/brand/item-p-123');
  });

  it('records snapshots and computes UP/DOWN/SAME deltas accurately', () => {
    const url = 'https://www.trendyol.com/brand/item-p-123';
    const h1 = recordPriceSnapshot({}, url, 'Test Item', 500, 'TRY', '2026-12-20T10:00:00Z');
    const up = computePriceDelta(h1, url, 590, 'TRY');
    expect(up?.direction).toBe('UP');
    expect(up?.diffAmount).toBe(90);
    expect(up?.diffPct).toBe(18);

    const down = computePriceDelta(h1, url, 450, 'TRY');
    expect(down?.direction).toBe('DOWN');
    expect(down?.diffAmount).toBe(-50);
    expect(down?.diffPct).toBe(-10);

    const same = computePriceDelta(h1, url, 500, 'TRY');
    expect(same?.direction).toBe('SAME');

    expect(computePriceDelta(h1, url, 20, 'USD')).toBeNull();
  });
});
