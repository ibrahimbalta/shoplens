import { describe, expect, it } from 'vitest';
import {
  calculateEstimatedSavingsTry,
  detectProductSector,
  generateCopyReadyFix,
  generateFaqParagraphFromQuestions,
  generateImprovedListingDraft,
  parseTrendyolUrl,
  ProductInputSchema,
  runDeterministicAuditRules,
} from './index.js';

describe('Seller Power Tools', () => {
  it('parses Trendyol store URLs and extracts storeSlug + merchantId', () => {
    const parsed = parseTrendyolUrl('https://www.trendyol.com/magaza/katia-and-bony-m-4227');
    expect(parsed.valid).toBe(true);
    expect(parsed.type).toBe('STORE');
    expect(parsed.storeSlug).toBe('katia-and-bony');
    expect(parsed.merchantId).toBe('4227');
  });

  it('parses Trendyol product URLs and rejects non-Trendyol URLs', () => {
    const prod = parseTrendyolUrl('https://www.trendyol.com/marka/termos-p-12345678');
    expect(prod.type).toBe('PRODUCT');
    expect(prod.productId).toBe('12345678');

    const invalid = parseTrendyolUrl('https://example.com/shop');
    expect(invalid.valid).toBe(false);
  });

  it('generates ready-to-paste FAQ paragraph from recurring customer questions', () => {
    const faq = generateFaqParagraphFromQuestions([
      'Kalıbı dar mı, 1 beden büyük mü almalıyım?',
      'Makinede 30 derecede yıkanır mı?',
      'Paket içinde kaç adet geliyor?',
    ]);

    expect(faq.detectedTopics).toContain('Beden & Kalıp');
    expect(faq.detectedTopics).toContain('Yıkama & Bakım');
    expect(faq.detectedTopics).toContain('Paket İçeriği');
    expect(faq.faqParagraph).toContain('SIK SORULAN BİLGİLER');
    expect(faq.insights.questionCount).toBe(3);
  });

  it('classifies English Etsy/Amazon reviews into positive, complaints, and questions with topic detection', () => {
    const en = generateFaqParagraphFromQuestions([
      'Arrived broken and leaked inside the shipping box, very disappointed.',
      'Does it come with a lid and gift box?',
      'Amazing quality and fast shipping, love it so much!',
    ]);
    expect(en.insights.complaintCount).toBeGreaterThanOrEqual(1);
    expect(en.insights.questionCount).toBeGreaterThanOrEqual(1);
    expect(en.insights.positiveCount).toBeGreaterThanOrEqual(1);
    expect(en.detectedTopics).toContain('Paket İçeriği');
    expect(en.detectedTopics).toContain('Materyal & Kalite');
  });

  it('does not trigger clothing Beden & Kalıp for magnetic toy reviews mentioning boyutu/hemen/renkleri', () => {
    const toy = generateFaqParagraphFromQuestions([
      'Düşünenler hiç düşünmesin hemen alsın.',
      'Mıknatısları gayet güçlü, renkleri boyutu güzel.',
      'Harika! Çocukların vakit geçirebileceği bir ürün tavsiye ederim.',
    ]);
    expect(toy.detectedTopics).not.toContain('Beden & Kalıp');
    expect(toy.detectedTopics).not.toContain('Paket İçeriği');
    expect(toy.insights.positiveCount).toBe(2);
    expect(toy.faqParagraph).toContain('GÜÇLÜ YÖNLER');
  });

  it('calculates conservative TL savings with transparent assumption note', () => {
    const savings = calculateEstimatedSavingsTry({
      roundTripReturnCostTry: 115,
      resolvedCriticalCount: 6,
      resolvedHighCount: 10,
    });

    expect(savings.estimatedPreventedReturns).toBe(28);
    expect(savings.estimatedSavingsTry).toBe(28 * 115);
    expect(savings.assumptionNote).toContain('115 TL');
  });

  it('generates copy-ready replacement text for misleading expectations', () => {
    const fix = generateCopyReadyFix(
      {
        title: 'Esnek Tayt',
        description: 'Özel kumaşı her bedene uyar ve kesinlikle bozulmaz.',
      },
      {
        name: 'Yanıltıcı İfade',
        description: 'Mutlak ifade',
        field: 'description',
        category: 'F_MISLEADING_EXPECTATION',
        severity: 'MEDIUM',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Beklenti riski',
        suggestion: 'Somutlaştırın',
        recommendedAction: 'REWRITE_DESCRIPTION',
      },
    );

    expect(fix).not.toContain('kesinlikle bozulmaz');
    expect(fix).toContain('belirtilen beden/numara aralığı');
  });

  it('detects electronics, cosmetics, and furniture sectors and finds sector-specific gaps', () => {
    const cable = ProductInputSchema.parse({
      title: 'Hızlı Şarj Kablosu 2 Metre',
      description: 'Dayanıklı şarj kablosu 100 cm uzunluğundadır, tüm telefonlarla uyumlu.',
      brand: 'VoltLine',
      images: [{ url: 'https://cdn.example.com/kablo.jpg', position: 0 }],
    });
    expect(detectProductSector(cable)).toBe('ELECTRONICS');
    const cableFindings = runDeterministicAuditRules(cable);
    expect(cableFindings.some((f) => f.name.includes('Uzunluk/Ölçü Çelişkisi'))).toBe(true);
    expect(cableFindings.some((f) => f.name.includes('Garanti Bilgisi Eksik'))).toBe(true);

    const serum = ProductInputSchema.parse({
      title: 'Hyaluronik Asit Yüz Serumu 30 ml',
      description: 'Nemlendirici etkili 30 ml yüz serumu, cam şişede gönderilir.',
      brand: 'DermaPure',
      images: [{ url: 'https://cdn.example.com/serum.jpg', position: 0 }],
    });
    expect(detectProductSector(serum)).toBe('COSMETICS');
    const serumFindings = runDeterministicAuditRules(serum);
    expect(serumFindings.some((f) => f.name.includes('Cilt / Saç Tipi'))).toBe(true);

    const desk = ProductInputSchema.parse({
      title: 'Çalışma Masası 120x60 cm Beyaz',
      description: '120x60 cm ölçülerinde beyaz çalışma masası, 18 mm suntalam gövde.',
      brand: 'EvMod',
      images: [{ url: 'https://cdn.example.com/masa.jpg', position: 0 }],
    });
    expect(detectProductSector(desk)).toBe('HOME_FURNITURE');
    const deskFindings = runDeterministicAuditRules(desk);
    expect(deskFindings.some((f) => f.name.includes('Kurulum / Demonte'))).toBe(true);

    const draft = generateImprovedListingDraft(serum, serumFindings);
    expect(draft.sector).toBe('COSMETICS');
    expect(draft.improvedDescription).toContain('Uygun Cilt / Saç Tipi');
  });

  it('catches cross-field attribute contradictions (Suni Deri vs Hakiki Deri, color mismatch) and bag/shoe/petshop rules', () => {
    const bag = ProductInputSchema.parse({
      title: 'Kadın Siyah Omuz Çantası Hakiki Deri',
      description: 'Şık günlük omuz çantası, hakiki deri dış yüzeye sahiptir.',
      brand: 'ModaBag',
      attributes: { Materyal: 'Suni Deri', Renk: 'Lacivert' },
      images: [
        { url: 'https://cdn.example.com/bag-1.jpg', position: 0 },
        { url: 'https://cdn.example.com/bag-2.jpg', position: 1 },
      ],
    });

    expect(detectProductSector(bag)).toBe('BAGS');
    const bagFindings = runDeterministicAuditRules(bag);
    expect(bagFindings.some((f) => f.name.includes('Materyal Çelişkisi'))).toBe(true);
    expect(bagFindings.some((f) => f.name.includes('Renk Çelişkisi'))).toBe(true);
    expect(bagFindings.some((f) => f.name.includes('Çanta Net Ölçüleri'))).toBe(true);

    const petToy = ProductInputSchema.parse({
      title: 'Otomatik Kedi Tuvaleti 60L',
      description: 'Akıllı kedi tuvaleti 60L hacimli, uygulama üzerinden takip edilebilir.',
      brand: 'Xenon Smart',
      images: [{ url: 'https://cdn.example.com/cat.jpg', position: 0 }],
    });
    expect(detectProductSector(petToy)).toBe('PETSHOP');
    const petFindings = runDeterministicAuditRules(petToy);
    expect(petFindings.some((f) => f.name.includes('Tek Görsel'))).toBe(true);
  });
});
