import type { QualityBand, RiskSeverity } from '@shoplens/shared';

export const BRAND_TOKENS = {
  primary: '#4F46E5', // Indigo 600 — güven ve teknoloji
  primaryHover: '#4338CA',
  surface: '#FFFFFF',
  background: '#F8FAFC', // Slate 50
  border: '#E2E8F0', // Slate 200
  textPrimary: '#0F172A', // Slate 900
  textSecondary: '#475569', // Slate 600
} as const;

export const QUALITY_BAND_CLASSES: Record<QualityBand, string> = {
  EXCELLENT: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  GOOD: 'bg-blue-50 text-blue-700 border-blue-200',
  NEEDS_IMPROVEMENT: 'bg-amber-50 text-amber-800 border-amber-200',
  CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const SEVERITY_CLASSES: Record<RiskSeverity, string> = {
  CRITICAL: 'bg-rose-100 text-rose-800 border-rose-200',
  HIGH: 'bg-orange-100 text-orange-800 border-orange-200',
  MEDIUM: 'bg-amber-100 text-amber-800 border-amber-200',
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
};
