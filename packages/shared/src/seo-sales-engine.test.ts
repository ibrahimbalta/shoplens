import { describe, expect, it } from 'vitest';
import { generateSeoSalesPackage, ProductInputSchema } from './index.js';

describe('SEO & High-Conversion Sales Copy Engine', () => {
  it('generates 3 SEO titles, structured Turkish sales description, keywords, and SEO score from real product data', () => {
    const product = ProductInputSchema.parse({
      title: 'Xenon Smart İnteraktif Kedi Oyuncağı Hareketli Kuyruk 3 Hız Modu Şarjlı',
      brand: 'Xenon Smart',
      category: 'Petshop > Kedi Oyuncağı',
      description: 'Kedinizin enerjisini atmasını sağlayan 3 hız modlu USB şarjlı hareketli oyuncak.',
      dimensions: { 'Şarj Tipi': 'USB-C', 'Çalışma Modu': '3 Hız Modu' },
      attributes: { Materyal: 'ABS + Silikon' },
      images: [
        { url: 'https://cdn.dsmcdn.com/1.jpg', position: 0 },
        { url: 'https://cdn.dsmcdn.com/2.jpg', position: 1 },
        { url: 'https://cdn.dsmcdn.com/3.jpg', position: 2 },
      ],
    });

    const pkg = generateSeoSalesPackage(product);
    expect(pkg.sector).toBe('PETSHOP');
    expect(pkg.seoScore).toBeGreaterThanOrEqual(50);
    expect(pkg.suggestedTitles).toHaveLength(3);
    expect(pkg.suggestedTitles[0]?.title).toContain('Xenon Smart');
    expect(pkg.salesDescription).toContain('ÖNE ÇIKAN ÖZELLİKLER & ÖLÇÜLER:');
    expect(pkg.salesDescription).toContain('USB-C');
    expect(pkg.salesDescription).toContain('ABS + Silikon');
    expect(pkg.keywords.length).toBeGreaterThanOrEqual(4);
  });

  it('flags missing SEO elements on a weak listing and strips misleading phrases from generated sales copy', () => {
    const weak = ProductInputSchema.parse({
      title: 'Kupa',
      description: 'Kesinlikle kırılmaz güzel kupa.',
    });

    const pkg = generateSeoSalesPackage(weak);
    expect(pkg.seoScore).toBeLessThan(50);
    expect(pkg.salesDescription).not.toContain('Kesinlikle kırılmaz');
    expect(pkg.checks.some((c) => !c.passed && c.label.includes('Başlık Uzunluğu'))).toBe(true);
  });

  it('scores Etsy English listings fairly without penalizing omitted shop name in title', () => {
    const etsy = ProductInputSchema.parse({
      marketplace: 'ETSY',
      title: 'FLOWERS Handcrafted Candle',
      brand: 'AsilesCandles',
      description:
        'Hand-poured botanical soy wax candle crafted with dried flowers.\nMaterials: Natural soy wax, cotton wick\nBurn time: 40 hours\nWeight: 220 g\nScent: Lavender & Vanilla',
      images: [
        { url: 'https://i.etsystatic.com/1/il_1588xN.1.jpg', position: 0 },
        { url: 'https://i.etsystatic.com/1/il_1588xN.2.jpg', position: 1 },
        { url: 'https://i.etsystatic.com/1/il_1588xN.3.jpg', position: 2 },
      ],
    });

    const pkg = generateSeoSalesPackage(etsy);
    expect(pkg.seoScore).toBeGreaterThanOrEqual(80);
    expect(pkg.checks.find((c) => c.label.includes('Etsy Uyumlu'))?.passed).toBe(true);
    expect(pkg.checks.find((c) => c.label.includes('Ayırt Edici'))?.passed).toBe(true);
  });
});
