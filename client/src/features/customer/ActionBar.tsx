import type { ReactNode } from 'react';
import { makeStyles } from 'tss-react/mui';

const useStyles = makeStyles()((theme) => ({
  root: {
    position: 'sticky',
    bottom: 0,
    zIndex: 2,
    marginTop: 'auto',
    marginInline: theme.spacing(-2),
    marginBottom: theme.spacing(-3),
    padding: theme.spacing(1.5, 2),
    paddingBottom: `max(${theme.spacing(1.5)}, env(safe-area-inset-bottom))`,
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1),
    background: 'rgba(245, 247, 250, 0.94)',
    backdropFilter: 'blur(8px)',
    borderTop: `1px solid ${theme.palette.divider}`,
    [theme.breakpoints.up('sm')]: {
      position: 'static',
      margin: 0,
      padding: 0,
      background: 'transparent',
      backdropFilter: 'none',
      borderTop: 'none',
    },
  },
}));

export function ActionBar({ children }: { children: ReactNode }) {
  const { classes } = useStyles();
  return <div className={classes.root}>{children}</div>;
}
