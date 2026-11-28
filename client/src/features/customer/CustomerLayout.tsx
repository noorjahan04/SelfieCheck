import LockIcon from '@mui/icons-material/Lock';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import { Box, Container, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { makeStyles } from 'tss-react/mui';
import { StepProgress } from './StepProgress';

const useStyles = makeStyles()((theme) => ({
  page: {
    minHeight: '100dvh',
    display: 'flex',
    flexDirection: 'column',
    background: theme.palette.background.default,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing(1),
    padding: theme.spacing(1.5, 2),
    paddingTop: `max(${theme.spacing(1.5)}, env(safe-area-inset-top))`,
  },
  brand: { display: 'flex', alignItems: 'center', gap: theme.spacing(1), fontWeight: 750 },
  logo: {
    display: 'grid',
    placeItems: 'center',
    width: 32,
    height: 32,
    borderRadius: 10,
    color: '#fff',
    background: theme.palette.primary.dark,
  },
  secure: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
    color: theme.palette.text.secondary,
    fontSize: '0.8125rem',
  },
  main: {
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(2.5),
    padding: theme.spacing(1, 2, 3),
    [theme.breakpoints.up('sm')]: {
      flexGrow: 0,
      margin: theme.spacing(2, 'auto', 6),
      padding: theme.spacing(4),
      background: theme.palette.background.paper,
      borderRadius: 20,
      border: `1px solid ${theme.palette.divider}`,
      boxShadow: '0 8px 32px rgba(11, 37, 69, 0.08)',
    },
  },
}));

interface CustomerLayoutProps {
  step: number | null;
  children: ReactNode;
}

export function CustomerLayout({ step, children }: CustomerLayoutProps) {
  const { classes } = useStyles();
  return (
    <Box className={classes.page}>
      <Box component="header" className={classes.header}>
        <Typography component="p" className={classes.brand}>
          <span className={classes.logo} aria-hidden>
            <VerifiedUserIcon fontSize="small" />
          </span>
          SelfieCheck
        </Typography>
        <span className={classes.secure}>
          <LockIcon sx={{ fontSize: 16 }} aria-hidden />
          Secure check
        </span>
      </Box>
      <Container component="main" maxWidth="sm" disableGutters className={classes.main}>
        {step !== null && <StepProgress current={step} />}
        {children}
      </Container>
    </Box>
  );
}
