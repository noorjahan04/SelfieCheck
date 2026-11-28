import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { makeStyles } from 'tss-react/mui';

const useStyles = makeStyles()((theme) => ({
  root: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: theme.spacing(1.5),
    padding: theme.spacing(6, 2),
  },
  icon: { fontSize: 48, color: theme.palette.text.secondary },
  errorIcon: { fontSize: 48, color: theme.palette.error.main },
}));

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  const { classes } = useStyles();
  return (
    <Box className={classes.root} role="status" aria-live="polite">
      <CircularProgress aria-hidden />
      <Typography color="text.secondary">{label}</Typography>
    </Box>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }: ErrorStateProps) {
  const { classes } = useStyles();
  return (
    <Box className={classes.root} role="alert">
      <ErrorOutlineIcon className={classes.errorIcon} aria-hidden />
      <Typography variant="h3" component="p">
        {title}
      </Typography>
      <Typography color="text.secondary">{message}</Typography>
      {onRetry && (
        <Button variant="contained" onClick={onRetry}>
          Retry
        </Button>
      )}
    </Box>
  );
}

interface EmptyStateProps {
  title: string;
  message?: string;
  action?: ReactNode;
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  const { classes } = useStyles();
  return (
    <Box className={classes.root}>
      <InboxOutlinedIcon className={classes.icon} aria-hidden />
      <Typography variant="h3" component="p">
        {title}
      </Typography>
      {message && <Typography color="text.secondary">{message}</Typography>}
      {action}
    </Box>
  );
}
