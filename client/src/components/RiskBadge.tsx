import { Chip } from '@mui/material';
import type { RiskLevel } from '@selfiecheck/shared';
import { riskLabel } from '../lib/risk';

// Soft tinted pill with a status dot: colour carries the meaning without shouting.
const RISK_DISPLAY = {
  LOW: { color: '#0f7b4f', bg: '#e6f5ee', border: '#bfe3d0' },
  MEDIUM: { color: '#9a4a07', bg: '#fdf1e1', border: '#f3d3a6' },
  HIGH: { color: '#b42318', bg: '#fdecea', border: '#f5c2bd' },
} as const;

interface RiskBadgeProps {
  level: RiskLevel;
  score: number;
  size?: 'small' | 'medium';
}

export function RiskBadge({ level, score, size = 'small' }: RiskBadgeProps) {
  const { color, bg, border } = RISK_DISPLAY[level];
  const label = riskLabel(level);
  return (
    <Chip
      size={size}
      icon={
        <span
          aria-hidden
          style={{ width: 8, height: 8, borderRadius: '50%', background: color, marginLeft: 10 }}
        />
      }
      label={`${label} risk · ${score}`}
      aria-label={`${label} risk, score ${score} out of 100`}
      sx={{
        color,
        background: bg,
        border: `1px solid ${border}`,
        '& .MuiChip-icon': { mr: -0.25 },
      }}
    />
  );
}
