import { Button, List, ListItem, ListItemText, Paper, Stack, Typography } from '@mui/material';
import { makeStyles } from 'tss-react/mui';
import type { ApiError } from '../../api/http';
import type { AuditEntry } from '../../api/types';
import { formatDateTime } from '../../lib/format';
import type { RequestStatus } from '../../store/requestStatus';

const ACTION_LABELS: Record<string, string> = {
  LINK_CREATED: 'Link created',
  LINK_EXPIRED: 'Link expired',
  SELFIE_SUBMITTED: 'Selfie submitted',
  DECISION_RECORDED: 'First decision recorded',
  SENT_BACK: 'Sent back to reviewer',
  DECISION_CONFIRMED: 'Decision confirmed (final)',
};

const useStyles = makeStyles()((theme) => ({
  root: { padding: theme.spacing(2.5) },
  reason: { whiteSpace: 'pre-wrap' },
}));

interface HistoryTimelineProps {
  entries: AuditEntry[];
  status: RequestStatus;
  error: ApiError | null;
  onRetry: () => void;
}

export function HistoryTimeline({ entries, status, error, onRetry }: HistoryTimelineProps) {
  const { classes } = useStyles();

  const renderBody = () => {
    if (status === 'failed') {
      return (
        <Stack direction="row" spacing={2} alignItems="center" role="alert">
          <Typography color="error">{error?.message ?? 'The history did not load.'}</Typography>
          <Button onClick={onRetry}>Retry</Button>
        </Stack>
      );
    }
    if (status !== 'succeeded') {
      return (
        <Typography color="text.secondary" role="status">
          Loading history…
        </Typography>
      );
    }
    if (entries.length === 0) {
      return <Typography color="text.secondary">No actions recorded yet.</Typography>;
    }
    return (
      <List component="ol" dense>
        {entries.map((entry) => (
          <ListItem key={entry.id} disableGutters divider alignItems="flex-start">
            <ListItemText
              primary={`${ACTION_LABELS[entry.action] ?? entry.action} · ${entry.actorName}`}
              secondary={
                <>
                  <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                  {entry.reason && (
                    <Typography component="span" display="block" className={classes.reason}>
                      {entry.reason}
                    </Typography>
                  )}
                </>
              }
            />
          </ListItem>
        ))}
      </List>
    );
  };

  return (
    <Paper
      variant="outlined"
      className={classes.root}
      component="section"
      aria-labelledby="history-title"
    >
      <Typography variant="h2" id="history-title" gutterBottom>
        History
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Every key action is recorded with who, what, when and why. Entries cannot be edited.
      </Typography>
      {renderBody()}
    </Paper>
  );
}
