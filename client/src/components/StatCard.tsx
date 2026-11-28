import { Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { makeStyles } from 'tss-react/mui';

export type StatTone = 'indigo' | 'red' | 'amber' | 'green' | 'sky';

const TONES: Record<StatTone, { fg: string; bg: string }> = {
  indigo: { fg: '#144835', bg: '#e3f0ea' },
  red: { fg: '#b42318', bg: '#fdecea' },
  amber: { fg: '#9a4a07', bg: '#fdf1e1' },
  green: { fg: '#0f7b4f', bg: '#e6f5ee' },
  sky: { fg: '#1b6a9c', bg: '#e3f1fa' },
};

const useStyles = makeStyles()((theme) => ({
  card: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    padding: theme.spacing(2.25, 2.5),
    height: '100%',
    borderRadius: 14,
  },
  icon: {
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  value: {
    fontSize: '1.75rem',
    fontWeight: 700,
    lineHeight: 1.1,
    letterSpacing: '-0.02em',
    fontVariantNumeric: 'tabular-nums',
  },
}));

interface StatCardProps {
  icon: ReactNode;
  value: string | number;
  label: string;
  tone?: StatTone;
}

export function StatCard({ icon, value, label, tone = 'indigo' }: StatCardProps) {
  const { classes } = useStyles();
  const { fg, bg } = TONES[tone];
  return (
    <Paper variant="outlined" className={classes.card}>
      <span className={classes.icon} style={{ color: fg, background: bg }} aria-hidden>
        {icon}
      </span>
      <div>
        <div className={classes.value}>{value}</div>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      </div>
    </Paper>
  );
}
