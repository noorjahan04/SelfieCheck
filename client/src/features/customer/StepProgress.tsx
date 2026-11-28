import { Typography } from '@mui/material';
import { makeStyles } from 'tss-react/mui';

const CUSTOMER_STEPS = ['Get ready', 'Take photo', 'Check and send'] as const;

const useStyles = makeStyles()((theme) => ({
  root: { display: 'flex', flexDirection: 'column', gap: theme.spacing(1) },
  bars: {
    display: 'grid',
    gridTemplateColumns: `repeat(${CUSTOMER_STEPS.length}, 1fr)`,
    gap: theme.spacing(0.75),
    listStyle: 'none',
    margin: 0,
    padding: 0,
  },
  bar: {
    height: 6,
    borderRadius: 999,
    background: theme.palette.divider,
    transition: 'background 200ms ease',
  },
  done: { background: theme.palette.primary.main },
  label: { color: theme.palette.text.secondary, fontWeight: 600 },
}));

export function StepProgress({ current }: { current: number }) {
  const { classes, cx } = useStyles();
  return (
    <nav aria-label="Progress" className={classes.root}>
      <Typography variant="body2" className={classes.label}>
        Step {current + 1} of {CUSTOMER_STEPS.length} · {CUSTOMER_STEPS[current]}
      </Typography>
      <ol className={classes.bars}>
        {CUSTOMER_STEPS.map((label, index) => (
          <li
            key={label}
            aria-label={label}
            aria-current={index === current ? 'step' : undefined}
            className={cx(classes.bar, index <= current && classes.done)}
          />
        ))}
      </ol>
    </nav>
  );
}
