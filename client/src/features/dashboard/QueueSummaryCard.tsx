import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Button, Paper, Typography } from '@mui/material';
import { RISK_LEVELS } from '@selfiecheck/shared';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { makeStyles } from 'tss-react/mui';
import type { QueueSummary } from '../../api/types';
import { formatWaiting } from '../../lib/format';
import { riskLabel } from '../../lib/risk';

const RISK_COLOUR = { LOW: '#0f9d6b', MEDIUM: '#e08a1e', HIGH: '#d92d20' } as const;

const useStyles = makeStyles()((theme) => ({
  card: {
    height: '100%',
    padding: theme.spacing(2.5, 3),
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(2),
    borderRadius: 14,
  },
  header: { display: 'flex', alignItems: 'center', gap: theme.spacing(1.5) },
  icon: {
    display: 'grid',
    placeItems: 'center',
    width: 40,
    height: 40,
    borderRadius: 10,
    color: theme.palette.primary.main,
    background: `${theme.palette.primary.main}14`,
  },
  total: { fontSize: '2.5rem', fontWeight: 700, lineHeight: 1, letterSpacing: '-0.03em' },
  bar: {
    display: 'flex',
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    background: theme.palette.divider,
  },
  legend: { margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: theme.spacing(0.75) },
  legendRow: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    fontSize: '0.875rem',
  },
  dot: { width: 9, height: 9, borderRadius: '50%', flexShrink: 0 },
  count: { marginLeft: 'auto', fontWeight: 650, fontVariantNumeric: 'tabular-nums' },
}));

interface QueueSummaryCardProps {
  title: string;
  icon: ReactNode;
  summary: QueueSummary;
  waitingLabel: string;
  /** Extra line shown under the numbers, for example how many were sent back. */
  extraFact?: string | null;
  to: string;
  actionLabel: string;
}

export function QueueSummaryCard({
  title,
  icon,
  summary,
  waitingLabel,
  extraFact,
  to,
  actionLabel,
}: QueueSummaryCardProps) {
  const { classes } = useStyles();
  const headingId = `summary-${to.replaceAll('/', '-')}`;
  const levels = [...RISK_LEVELS].reverse();

  return (
    <Paper
      variant="outlined"
      className={classes.card}
      component="section"
      aria-labelledby={headingId}
    >
      <div className={classes.header}>
        <span className={classes.icon} aria-hidden>
          {icon}
        </span>
        <Typography variant="h2" id={headingId}>
          {title}
        </Typography>
      </div>

      <div>
        <span className={classes.total}>{summary.total}</span>{' '}
        <Typography component="span" color="text.secondary">
          {waitingLabel}
        </Typography>
      </div>

      <div>
        <div className={classes.bar} role="img" aria-label="Share of waiting items by risk level">
          {levels.map((level) =>
            summary.byRisk[level] > 0 ? (
              <span
                key={level}
                style={{
                  width: `${(summary.byRisk[level] / summary.total) * 100}%`,
                  background: RISK_COLOUR[level],
                }}
              />
            ) : null,
          )}
        </div>
        <ul className={classes.legend} aria-label="By risk level" style={{ marginTop: 14 }}>
          {levels.map((level) => (
            <li key={level} className={classes.legendRow}>
              <span className={classes.dot} style={{ background: RISK_COLOUR[level] }} />
              {riskLabel(level)} risk
              <span className={classes.count}>{summary.byRisk[level]}</span>
            </li>
          ))}
        </ul>
      </div>

      {(summary.oldestSubmittedAt || extraFact || summary.total === 0) && (
        <div>
          {summary.oldestSubmittedAt && (
            <Typography variant="body2" color="text.secondary">
              Oldest has been waiting {formatWaiting(summary.oldestSubmittedAt)}
            </Typography>
          )}
          {extraFact && (
            <Typography variant="body2" color="text.secondary">
              {extraFact}
            </Typography>
          )}
          {summary.total === 0 && (
            <Typography variant="body2" color="text.secondary">
              Nothing is waiting. Nice work.
            </Typography>
          )}
        </div>
      )}

      <Button
        component={RouterLink}
        to={to}
        variant="contained"
        endIcon={<ArrowForwardIcon />}
        sx={{ mt: 'auto', alignSelf: 'flex-start' }}
      >
        {actionLabel}
      </Button>
    </Paper>
  );
}
