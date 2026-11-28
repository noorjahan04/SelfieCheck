import LinkOffIcon from '@mui/icons-material/LinkOff';
import { Box, Typography } from '@mui/material';
import { makeStyles } from 'tss-react/mui';
import type { LinkProblem } from '../customerSlice';

const MESSAGES: Record<LinkProblem, { title: string; message: string }> = {
  USED: {
    title: 'This link has already been used',
    message:
      'Each link works only once. If you still need to send a selfie, contact support and ask for a new link.',
  },
  EXPIRED: {
    title: 'This link has expired',
    message: 'For your safety, links only work for a short time. Contact support for a new link.',
  },
  UNKNOWN: {
    title: "This link can't be used",
    message:
      'Check that you opened the full link from your message. If it still does not work, ask for a new link.',
  },
};

const useStyles = makeStyles()((theme) => ({
  root: { textAlign: 'center', display: 'flex', flexDirection: 'column', gap: theme.spacing(2) },
  icon: { fontSize: 64, color: theme.palette.text.secondary, margin: '0 auto' },
}));

export function LinkProblemStep({ problem }: { problem: LinkProblem }) {
  const { classes } = useStyles();
  const { title, message } = MESSAGES[problem];
  return (
    <Box className={classes.root} role="alert">
      <LinkOffIcon className={classes.icon} aria-hidden />
      <Typography variant="h1">{title}</Typography>
      <Typography>{message}</Typography>
    </Box>
  );
}
