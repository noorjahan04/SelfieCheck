import type { RiskLevel } from '@selfiecheck/shared';

const RISK_LABELS: Record<RiskLevel, string> = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High' };

export function riskLabel(level: RiskLevel): string {
  return RISK_LABELS[level];
}
