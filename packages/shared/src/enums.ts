export const ORG_ROLES = ['OWNER', 'ADMIN', 'EDITOR', 'VIEWER'] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export const PLAN_CODES = ['FREE', 'STARTER', 'PRO', 'AGENCY'] as const;
export type PlanCode = (typeof PLAN_CODES)[number];

export const MARKETPLACE_TYPES = [
  'TRENDYOL',
  'HEPSIBURADA',
  'N11',
  'AMAZON_TR',
  'ETSY',
  'CUSTOM',
] as const;
export type MarketplaceType = (typeof MARKETPLACE_TYPES)[number];

export const AUDIT_CATEGORIES = [
  'A_TITLE_DESC_CONSISTENCY',
  'B_IMAGE_TEXT_CONSISTENCY',
  'C_DIMENSION_TECH_MISMATCH',
  'D_VARIANT_ERROR',
  'E_MISSING_ATTRIBUTES',
  'F_MISLEADING_EXPECTATION',
  'G_CATEGORY_MISMATCH',
  'H_DESCRIPTION_AMBIGUITY',
  'I_CONFLICTING_TECH_SPECS',
] as const;
export type AuditCategory = (typeof AUDIT_CATEGORIES)[number];

export const AUDIT_CATEGORY_LABELS: Record<AuditCategory, string> = {
  A_TITLE_DESC_CONSISTENCY: 'Başlık ve Açıklama Tutarlılığı',
  B_IMAGE_TEXT_CONSISTENCY: 'Görsel ve Metin Tutarlılığı',
  C_DIMENSION_TECH_MISMATCH: 'Ölçü ve Teknik Bilgi Uyuşmazlığı',
  D_VARIANT_ERROR: 'Varyant Hatası',
  E_MISSING_ATTRIBUTES: 'Eksik Ürün Özellikleri',
  F_MISLEADING_EXPECTATION: 'Yanlış Beklenti Oluşturan İfade',
  G_CATEGORY_MISMATCH: 'Kategoriye Uygun Olmayan Bilgi',
  H_DESCRIPTION_AMBIGUITY: 'Ürün Açıklamasında Belirsizlik',
  I_CONFLICTING_TECH_SPECS: 'Birbiriyle Çelişen Teknik Bilgiler',
};

export const RISK_SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;
export type RiskSeverity = (typeof RISK_SEVERITIES)[number];

export const RISK_SEVERITY_LABELS: Record<RiskSeverity, string> = {
  CRITICAL: 'Kritik',
  HIGH: 'Yüksek',
  MEDIUM: 'Orta',
  LOW: 'Düşük',
};

export const QUALITY_BANDS = [
  'EXCELLENT',
  'GOOD',
  'NEEDS_IMPROVEMENT',
  'CRITICAL',
] as const;
export type QualityBand = (typeof QUALITY_BANDS)[number];

export const QUALITY_BAND_META: Record<
  QualityBand,
  { label: string; minScore: number; maxScore: number; color: string }
> = {
  EXCELLENT: {
    label: 'Çok iyi',
    minScore: 90,
    maxScore: 100,
    color: 'emerald',
  },
  GOOD: {
    label: 'İyi',
    minScore: 75,
    maxScore: 89,
    color: 'blue',
  },
  NEEDS_IMPROVEMENT: {
    label: 'Düzeltilmesi gereken noktalar var',
    minScore: 50,
    maxScore: 74,
    color: 'amber',
  },
  CRITICAL: {
    label: 'Kritik sorunlar mevcut',
    minScore: 0,
    maxScore: 49,
    color: 'rose',
  },
};

export const RECOMMENDATION_ACTIONS = [
  'FIX_TITLE',
  'REWRITE_DESCRIPTION',
  'COMPLETE_ATTRIBUTES',
  'IMPROVE_VARIANT',
  'RESOLVE_IMAGE_MISMATCH',
  'REVIEW_FINDING',
] as const;
export type RecommendationAction = (typeof RECOMMENDATION_ACTIONS)[number];

export const RECOMMENDATION_ACTION_LABELS: Record<RecommendationAction, string> = {
  FIX_TITLE: 'Başlığı düzelt',
  REWRITE_DESCRIPTION: 'Açıklamayı yeniden yaz',
  COMPLETE_ATTRIBUTES: 'Eksik bilgileri tamamla',
  IMPROVE_VARIANT: 'Varyant açıklamasını iyileştir',
  RESOLVE_IMAGE_MISMATCH: 'Görsel ile açıklama uyuşmazlığını gider',
  REVIEW_FINDING: 'Tespit edilen hatayı incele',
};

export const FINDING_STATUSES = [
  'OPEN',
  'RESOLVED',
  'IGNORED',
  'NEEDS_VERIFICATION',
] as const;
export type FindingStatus = (typeof FINDING_STATUSES)[number];
