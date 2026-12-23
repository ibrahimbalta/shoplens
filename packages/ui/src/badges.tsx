import React from 'react';
import {
  getQualityBand,
  QUALITY_BAND_META,
  RISK_SEVERITY_LABELS,
  type RiskSeverity,
} from '@shoplens/shared';
import { QUALITY_BAND_CLASSES, SEVERITY_CLASSES } from './tokens.js';

export interface QualityScoreBadgeProps {
  score: number;
  showLabel?: boolean;
  className?: string;
}

export function QualityScoreBadge({
  score,
  showLabel = true,
  className = '',
}: QualityScoreBadgeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const band = getQualityBand(clamped);
  const meta = QUALITY_BAND_META[band];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${QUALITY_BAND_CLASSES[band]} ${className}`}
    >
      <span>{clamped}/100</span>
      {showLabel && <span className="font-medium">• {meta.label}</span>}
    </span>
  );
}

export interface SeverityBadgeProps {
  severity: RiskSeverity;
  requiresVerification?: boolean;
  className?: string;
}

export function SeverityBadge({
  severity,
  requiresVerification = false,
  className = '',
}: SeverityBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${SEVERITY_CLASSES[severity]} ${className}`}
    >
      <span>{RISK_SEVERITY_LABELS[severity]}</span>
      {requiresVerification && <span className="opacity-80">(Doğrulama Gerekli)</span>}
    </span>
  );
}
