import { describe, expect, it } from 'vitest';
import { ProductInputSchema } from '@shoplens/shared';
import { generateAmazonListingKit, generateEtsyTags } from './marketplace-growth';

describe('marketplace growth helpers', () => {
  it('generates at most 13 unique Etsy tags, each <= 20 characters', () => {
    const product = ProductInputSchema.parse({
      marketplace: 'ETSY',
      title: 'Handmade Scented Soy Wax Candle with Dried Flowers Lavender Vanilla Gift',
      category: 'Home & Living > Candles',
      description: 'Hand-poured natural soy wax candle crafted in small batches as a handmade gift.',
      attributes: { Materials: 'Natural soy wax, cotton wick', Scent: 'Lavender vanilla' },
      dimensions: { Weight: '220 g' },
    });

    const tags = generateEtsyTags(product);
    expect(tags.length).toBeGreaterThanOrEqual(6);
    expect(tags.length).toBeLessThanOrEqual(13);
    expect(new Set(tags).size).toBe(tags.length);
    for (const tag of tags) {
      expect(tag.length).toBeGreaterThanOrEqual(3);
      expect(tag.length).toBeLessThanOrEqual(20);
    }
  });

  it('generates 5 Amazon bullets and <= 249 byte backend search terms without repeating title words', () => {
    const product = ProductInputSchema.parse({
      marketplace: 'AMAZON_TR',
      brand: 'Anker',
      title: 'Portable Power Station 1024Wh',
      category: 'Electronics > Solar Generators',
      description:
        'Fast AC recharge solar generator with LiFePO4 battery cells, outdoor camping backup emergency supply, LED display and dual USB-C ports.',
      attributes: { Battery: 'LiFePO4', Output: '1800W' },
      dimensions: { Weight: '12 kg' },
      variants: [{ color: 'Black', size: '1024Wh' }],
    });

    const kit = generateAmazonListingKit(product);
    expect(kit.bullets).toHaveLength(5);
    expect(kit.backendBytes).toBeLessThanOrEqual(249);
    const words = kit.backendSearchTerms.split(/\s+/).filter(Boolean);
    expect(words).not.toContain('portable');
    expect(words).not.toContain('power');
    expect(words).not.toContain('station');
    expect(words.length).toBeGreaterThan(3);
  });

  it('does not join cross-dash Etsy tags and emits Turkish Amazon bullets without Trendyol boilerplate', () => {
    const trToy = ProductInputSchema.parse({
      marketplace: 'TRENDYOL',
      brand: 'M&H',
      title: 'M&H Geometrik Şekil Eşleştirme - 42 Parça Ayıcık Oyunu - 16 Görevli Eğitici ve Öğretici Zeka Oyunu',
      description: "Trendyol'a özel indirim ve yorumlarını inceleyin. Çocuklar için dayanıklı ahşap zeka oyunu seti.",
      images: [],
    });

    const tags = generateEtsyTags(trToy);
    expect(tags).not.toContain('eşleştirme parça');
    expect(tags).not.toContain('oyunu görevli');
    expect(tags).toContain('geometrik şekil');
    expect(tags).toContain('ayıcık oyunu');

    const kit = generateAmazonListingKit(trToy);
    expect(kit.bullets[0]).toContain('ORİJİNAL M&H KALİTESİ');
    expect(kit.bullets[0]).not.toContain('designed for reliable');
    expect(kit.bullets.join(' ')).not.toMatch(/trendyol['’]?a özel/i);
  });
});
