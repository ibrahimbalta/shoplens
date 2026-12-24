import { describe, expect, it } from 'vitest';
import { ProductInputSchema } from '@shoplens/shared';
import {
  analyzeEtsySeoDeep,
  checkEtsyIpTrademarkRisks,
  findRepeatedTitleWords,
  isEtsyUrl,
} from './etsy-seo-guard';

describe('Etsy SEO & IP trademark guard', () => {
  it('flags high-risk trademarks and copycat phrasing without false-positive substring matches', () => {
    const risky = checkEtsyIpTrademarkRisks(
      'Disney inspired by Baby Yoda Stanley Cup mug dupe',
    );
    const terms = risky.map((r) => r.term.toLowerCase());
    expect(terms).toContain('disney');
    expect(terms).toContain('baby yoda');
    expect(terms).toContain('stanley cup');
    expect(terms).toContain('inspired by');
    expect(terms).toContain('dupe');

    // Benign listing must stay clean (no substring collision like "category" containing "ego" or "pineapple")
    const clean = checkEtsyIpTrademarkRisks(
      'Handmade Ceramic Mug Pine Cone Gift Set Soy Wax Candle Category',
    );
    expect(clean).toHaveLength(0);
  });

  it('detects keyword stuffing when a word repeats 3+ times in title', () => {
    expect(findRepeatedTitleWords('Candle Soy Candle Gift Candle Scented')).toContain('candle');
    expect(findRepeatedTitleWords('Handmade Ceramic Coffee Mug Gift')).toHaveLength(0);
  });

  it('produces deep Etsy readiness score and detects clean vs risky listings', () => {
    const good = ProductInputSchema.parse({
      marketplace: 'ETSY',
      title: 'Handmade Ceramic Coffee Mug with Botanical Leaf Print — 12 oz Stoneware',
      description:
        'Wheel-thrown stoneware coffee mug featuring hand-painted botanical leaves. Holds 12 oz, dishwasher and microwave safe, packed securely in a recyclable gift box for everyday use.',
      images: Array.from({ length: 9 }, (_, i) => ({
        url: `https://i.etsystatic.com/123/r/il/aaa/1/il_1588xN.${i}.jpg`,
        position: i,
      })),
    });
    const report = analyzeEtsySeoDeep(
      good,
      ['ceramic coffee mug', 'handmade stoneware', 'botanical gift', 'leaf print mug', 'artisan cup', 'coffee lover gift', 'housewarming gift', 'eco friendly gift', 'tea mug', 'stoneware'],
      { hasShippingInfo: true },
    );
    expect(report.ipMatches).toHaveLength(0);
    expect(report.score).toBe(100);

    const bad = ProductInputSchema.parse({
      marketplace: 'ETSY',
      title: 'SALE DISNEY MUG MUG MUG INSPIRED BY MARVEL',
      description: 'Cute mug.',
      images: [{ url: 'https://i.etsystatic.com/1.jpg', position: 0 }],
    });
    const badReport = analyzeEtsySeoDeep(bad, ['mug'], { hasShippingInfo: false });
    expect(badReport.ipMatches.length).toBeGreaterThanOrEqual(3);
    expect(badReport.score).toBeLessThan(35);
    expect(badReport.checks.find((c) => c.id === 'ip_risk')?.status).toBe('fail');
    expect(badReport.checks.find((c) => c.id === 'mobile_hook')?.status).toBe('fail');
  });

  it('detects Etsy URLs safely', () => {
    expect(isEtsyUrl('https://www.etsy.com/listing/12345/ceramic-mug')).toBe(true);
    expect(isEtsyUrl('https://www.trendyol.com/marka/urun-p-1')).toBe(false);
  });
});
