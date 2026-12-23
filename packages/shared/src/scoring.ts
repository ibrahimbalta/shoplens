import {
  QUALITY_BAND_META,
  type AuditCategory,
  type QualityBand,
  type RiskSeverity,
} from './enums.js';
import type { AuditFindingOutput } from './schemas.js';

export const SEVERITY_PENALTY: Record<RiskSeverity, number> = {
  CRITICAL: 22,
  HIGH: 12,
  MEDIUM: 6,
  LOW: 2,
};

export const QUALITY_SCORE_DISCLAIMER =
  'Bu puan ürün listeleme tutarlılığı ve bilgi kalitesini ölçer; yeterli doğrulanmış geçmiş mağaza verisi olmadan kesin iade olasılığı olarak yorumlanmamalıdır.';

export interface ScoringOptions {
  /**
   * Mağazanın geçmiş iade öğrenme profilinden gelen kategori bazlı risk ağırlıkları.
   * Değerler [1.0, 1.25] aralığında sınırlandırılır.
   */
  categoryMultipliers?: Partial<Record<AuditCategory, number>>;
}

export interface QualityScoreResult {
  score: number;
  band: QualityBand;
  bandLabel: string;
  bandColor: string;
  disclaimer: string;
  countsBySeverity: Record<RiskSeverity, number>;
  verificationRequiredCount: number;
}

export function getQualityBand(score: number): QualityBand {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  if (clamped >= 90) return 'EXCELLENT';
  if (clamped >= 75) return 'GOOD';
  if (clamped >= 50) return 'NEEDS_IMPROVEMENT';
  return 'CRITICAL';
}

export function calculateQualityScore(
  findings: Pick<
    AuditFindingOutput,
    'category' | 'severity' | 'requiresVerification' | 'confidence'
  >[],
  options: ScoringOptions = {},
): QualityScoreResult {
  const countsBySeverity: Record<RiskSeverity, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };

  let verificationRequiredCount = 0;
  let totalPenalty = 0;

  for (const finding of findings) {
    countsBySeverity[finding.severity] += 1;
    const needsVerification = finding.requiresVerification || finding.confidence < 0.65;
    if (needsVerification) {
      verificationRequiredCount += 1;
    }

    const basePenalty = SEVERITY_PENALTY[finding.severity];
    const rawMultiplier = options.categoryMultipliers?.[finding.category] ?? 1;
    const safeMultiplier = Math.max(1, Math.min(1.25, rawMultiplier));
    const verificationWeight = needsVerification ? 0.5 : 1;

    totalPenalty += basePenalty * safeMultiplier * verificationWeight;
  }

  const score = Math.max(0, Math.min(100, Math.round(100 - totalPenalty)));
  const band = getQualityBand(score);
  const meta = QUALITY_BAND_META[band];

  return {
    score,
    band,
    bandLabel: meta.label,
    bandColor: meta.color,
    disclaimer: QUALITY_SCORE_DISCLAIMER,
    countsBySeverity,
    verificationRequiredCount,
  };
}
