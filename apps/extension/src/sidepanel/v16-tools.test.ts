import { describe, expect, it } from 'vitest';
import { ProductInputSchema } from '@shoplens/shared';
import {
  calculateDesiShipping,
  generatePackageInsertCard,
  getWatchlistChangePct,
  parseBatchUrls,
  removeWatchlistItem,
  upsertWatchlistItem,
} from './v16-tools';

describe('v1.6 seller growth tools', () => {
  it('calculates TR domestic and international desi shipping accurately', () => {
    const tr = calculateDesiShipping({
      lengthCm: 30,
      widthCm: 20,
      heightCm: 15,
      actualWeightKg: 1.2,
      carrierId: 'trendyol_express',
    });
    // 30*20*15 / 3000 = 3 desi
    expect(tr.volumetricDesi).toBe(3);
    expect(tr.chargeableDesi).toBe(3);
    expect(tr.estimatedOutboundTry).toBe(65); // 46 + 2*9.5
    expect(tr.estimatedReturnRoundTripTry).toBe(140); // 65*2 + 10

    const heavy = calculateDesiShipping({
      lengthCm: 10,
      widthCm: 10,
      heightCm: 10,
      actualWeightKg: 4.3,
      carrierId: 'aras',
    });
    expect(heavy.chargeableDesi).toBe(5); // actual weight > vol desi

    const intl = calculateDesiShipping({
      lengthCm: 25,
      widthCm: 20,
      heightCm: 10,
      actualWeightKg: 0.5,
      carrierId: 'etsy_export',
    });
    expect(intl.divisor).toBe(5000);
    expect(intl.volumetricDesi).toBe(1);
    expect(intl.chargeableDesi).toBe(1);
  });

  it('upserts, tracks delta %, and removes watchlist items', () => {
    let list = upsertWatchlistItem(
      [],
      {
        url: 'https://www.trendyol.com/marka/urun-p-123?boutiqueId=1',
        title: 'Test Termos 500 ml',
        marketplace: 'TRENDYOL',
        price: 500,
        currency: 'TRY',
      },
      '2026-12-24T10:00:00Z',
    );
    expect(list).toHaveLength(1);
    expect(getWatchlistChangePct(list[0]!)).toBe(0);

    list = upsertWatchlistItem(
      list,
      {
        url: 'https://www.trendyol.com/marka/urun-p-123?merchantId=99',
        title: 'Test Termos 500 ml',
        marketplace: 'TRENDYOL',
        price: 450,
        currency: 'TRY',
      },
      '2026-12-25T10:00:00Z',
    );
    expect(list).toHaveLength(1); // deduplicated by normalized path
    expect(list[0]!.initialPrice).toBe(500);
    expect(list[0]!.previousPrice).toBe(500);
    expect(list[0]!.lastPrice).toBe(450);
    expect(getWatchlistChangePct(list[0]!)).toBe(-10);

    list = removeWatchlistItem(list, list[0]!.urlKey);
    expect(list).toHaveLength(0);
  });

  it('generates localized package insert cards for TR and EN', () => {
    const product = ProductInputSchema.parse({
      title: 'Pamuklu Oversize Tişört Siyah',
      description: 'Yumuşak pamuklu günlük tişört',
      brand: 'NordWear',
      images: [{ url: 'https://cdn.example.com/t.jpg', position: 0 }],
    });
    const tr = generatePackageInsertCard(product, 'APPAREL', 'NordWear', 'tr');
    expect(tr.headline).toContain('Teşekkür');
    expect(tr.careTips.length).toBeGreaterThanOrEqual(3);
    expect(tr.plainText).toContain('NordWear');

    const en = generatePackageInsertCard(product, 'ELECTRONICS', 'VoltLine', 'en');
    expect(en.headline).toContain('Thank You');
    expect(en.plainText).toContain('voltage');
  });

  it('parses, deduplicates, and caps valid HTTP/HTTPS batch URLs', () => {
    const urls = parseBatchUrls(
      [
        'https://www.trendyol.com/a/b-p-1',
        'not-a-url',
        'ftp://example.com/file',
        'https://www.trendyol.com/a/b-p-1',
        'https://www.etsy.com/listing/999/test',
      ].join('\n'),
    );
    expect(urls).toEqual([
      'https://www.trendyol.com/a/b-p-1',
      'https://www.etsy.com/listing/999/test',
    ]);
  });
});
