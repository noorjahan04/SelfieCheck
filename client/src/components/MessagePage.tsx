import { Box, Button, Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { makeStyles } from 'tss-react/mui';

const useStyles = makeStyles()((theme) => ({
  root: { display: 'flex', justifyContent: 'center', padding: theme.spacing(8, 2) },
  card: {
    maxWidth: 480,
    width: '100%',
    padding: theme.spacing(4),
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: theme.spacing(2),
  },
  icon: { fontSize: 56, color: theme.palette.text.secondary },
}));

interface MessagePageProps {
  icon: ReactNode;
  title: string;
  message: string;
  actionLabel?: string;
  actionTo?: string;
}

export function MessagePage({ icon, title, message, actionLabel, actionTo }: MessagePageProps) {
  const { classes } = useStyles();
  return (
    <Box className={classes.root}>
      <Paper className={classes.card} variant="outlined">
        <Box className={classes.icon} aria-hidden>
          {icon}
        </Box>
        <Typography variant="h1">{title}</Typography>
        <Typography color="text.secondary">{message}</Typography>
        {actionLabel && actionTo && (
          <Button variant="contained" component={RouterLink} to={actionTo}>
            {actionLabel}
          </Button>
        )}
      </Paper>
    </Box>
  );
}
