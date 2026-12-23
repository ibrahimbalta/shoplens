import { describe, expect, it } from 'vitest';
import {
  calculateQualityScore,
  getQualityBand,
  ProductInputSchema,
  runDeterministicAuditRules,
} from './index.js';

describe('Quality Scoring Engine', () => {
  it('returns 100 and EXCELLENT when there are no findings', () => {
    const result = calculateQualityScore([]);
    expect(result.score).toBe(100);
    expect(result.band).toBe('EXCELLENT');
    expect(result.bandLabel).toBe('Çok iyi');
  });

  it('maps score boundaries accurately to Turkish bands', () => {
    expect(getQualityBand(95)).toBe('EXCELLENT');
    expect(getQualityBand(90)).toBe('EXCELLENT');
    expect(getQualityBand(89)).toBe('GOOD');
    expect(getQualityBand(75)).toBe('GOOD');
    expect(getQualityBand(74)).toBe('NEEDS_IMPROVEMENT');
    expect(getQualityBand(50)).toBe('NEEDS_IMPROVEMENT');
    expect(getQualityBand(49)).toBe('CRITICAL');
    expect(getQualityBand(0)).toBe('CRITICAL');
  });

  it('applies half weight to findings requiring verification', () => {
    const confirmed = calculateQualityScore([
      {
        category: 'B_IMAGE_TEXT_CONSISTENCY',
        severity: 'CRITICAL',
        confidence: 0.95,
        requiresVerification: false,
      },
    ]);
    const unverified = calculateQualityScore([
      {
        category: 'B_IMAGE_TEXT_CONSISTENCY',
        severity: 'CRITICAL',
        confidence: 0.55,
        requiresVerification: true,
      },
    ]);

    expect(confirmed.score).toBe(78); // 100 - 22
    expect(unverified.score).toBe(89); // 100 - 11
    expect(unverified.verificationRequiredCount).toBe(1);
  });

  it('caps merchant learning profile multipliers at 1.25x', () => {
    const result = calculateQualityScore(
      [
        {
          category: 'C_DIMENSION_TECH_MISMATCH',
          severity: 'HIGH',
          confidence: 1,
          requiresVerification: false,
        },
      ],
      {
        categoryMultipliers: {
          C_DIMENSION_TECH_MISMATCH: 3.0, // should cap at 1.25 -> 12 * 1.25 = 15
        },
      },
    );
    expect(result.score).toBe(85);
  });
});

describe('Deterministic Audit Rules', () => {
  it('detects pack count contradiction between title and description', () => {
    const product = ProductInputSchema.parse({
      title: "3'lü Pamuklu Erkek Çorap Seti",
      description:
        'Yüksek kaliteli pamuklu kumaştan üretilmiştir. Paket içeriğinde 2 adet çorap bulunmaktadır. Uzunluk 24 cm.',
      brand: 'KalkanTekstil',
      category: 'Giyim > Çorap',
      images: [{ url: 'https://cdn.example.com/corap.jpg', position: 0 }],
    });

    const findings = runDeterministicAuditRules(product);
    const packFinding = findings.find((f) => f.category === 'A_TITLE_DESC_CONSISTENCY');
    expect(packFinding).toBeDefined();
    expect(packFinding?.severity).toBe('CRITICAL');
  });

  it('detects misleading absolute promises and missing dimensions', () => {
    const product = ProductInputSchema.parse({
      title: 'Esnek Spor Tayt',
      description: 'Özel kumaşı sayesinde her bedene uyar ve kesinlikle bozulmaz günlük kullanım içindir.',
      brand: 'FitMarka',
      images: [{ url: 'https://cdn.example.com/tayt.jpg', position: 0 }],
    });

    const findings = runDeterministicAuditRules(product);
    expect(findings.some((f) => f.category === 'F_MISLEADING_EXPECTATION')).toBe(true);
    expect(findings.some((f) => f.category === 'C_DIMENSION_TECH_MISMATCH')).toBe(true);
  });

  it('passes clean, complete product with 100 quality score', () => {
    const product = ProductInputSchema.parse({
      title: 'Paslanmaz Çelik Termos 500 ml Siyah',
      description:
        '304 paslanmaz çelik gövdeli, 500 ml kapasiteli ve 22 cm yüksekliğindeki termos sıcak içecekleri 6 saate kadar muhafaza eder.',
      brand: 'NordicSteel',
      category: 'Mutfak > Termos',
      dimensions: { heightCm: 22, capacityMl: 500 },
      variants: [{ color: 'Siyah', size: '500 ml', sku: 'TRM-500-BLK', price: 499, stock: 25 }],
      images: [
        { url: 'https://cdn.example.com/termos-1.jpg', position: 0 },
        { url: 'https://cdn.example.com/termos-2.jpg', position: 1 },
      ],
    });

    const findings = runDeterministicAuditRules(product);
    const score = calculateQualityScore(findings);
    expect(findings).toHaveLength(0);
    expect(score.score).toBe(100);
    expect(score.band).toBe('EXCELLENT');
  });
});
