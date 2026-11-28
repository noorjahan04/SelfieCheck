import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { CardActionArea, Chip, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { makeStyles } from 'tss-react/mui';
import type { QueueName, SubmissionListItem } from '../../api/types';
import { ApplicantAvatar } from '../../components/ApplicantAvatar';
import { RiskBadge } from '../../components/RiskBadge';
import { formatDateTime, fullName } from '../../lib/format';

const useStyles = makeStyles()((theme) => ({
  list: {
    listStyle: 'none',
    margin: 0,
    padding: theme.spacing(0, 1.5, 1.5),
    display: 'grid',
    gap: theme.spacing(1.25),
  },
  card: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    padding: theme.spacing(1.75, 1.5, 1.75, 2),
    borderRadius: 14,
    border: `1px solid ${theme.palette.divider}`,
    background: theme.palette.background.paper,
  },
  body: { flexGrow: 1, minWidth: 0, display: 'grid', gap: theme.spacing(0.75) },
  reason: { color: theme.palette.text.secondary },
  chevron: { color: theme.palette.text.secondary },
}));

export function QueueCards({ queue, items }: { queue: QueueName; items: SubmissionListItem[] }) {
  const { classes } = useStyles();
  return (
    <ul
      className={classes.list}
      aria-label={queue === 'review' ? 'Review queue' : 'Approval queue'}
    >
      {items.map((item) => {
        const [firstReason, ...otherReasons] = item.risk?.reasons ?? [];
        return (
          <li key={item.id}>
            <CardActionArea
              component={RouterLink}
              to={`/staff/submissions/${item.id}`}
              className={classes.card}
            >
              <ApplicantAvatar firstName={item.firstName} lastName={item.lastName} />
              <div className={classes.body}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography fontWeight={700}>{fullName(item)}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {item.reference}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {item.risk && <RiskBadge level={item.risk.level} score={item.risk.score} />}
                  {queue === 'review' && item.wasSentBack && (
                    <Chip size="small" color="warning" variant="outlined" label="Sent back" />
                  )}
                  {queue === 'approval' && (
                    <Chip
                      size="small"
                      variant="outlined"
                      label={`${item.reviewDecision === 'APPROVE' ? 'Approve' : 'Reject'} by ${item.reviewer?.name ?? '—'}`}
                    />
                  )}
                  {queue === 'approval' && item.isOwnDecision && (
                    <Chip size="small" variant="outlined" label="Your decision" />
                  )}
                </Stack>
                {firstReason && (
                  <Typography variant="body2" className={classes.reason}>
                    {firstReason.message}
                    {otherReasons.length > 0 && ` +${otherReasons.length} more`}
                  </Typography>
                )}
                <Typography variant="caption" color="text.secondary">
                  Submitted {formatDateTime(item.submittedAt)}
                </Typography>
              </div>
              <ChevronRightIcon className={classes.chevron} aria-hidden />
            </CardActionArea>
          </li>
        );
      })}
    </ul>
  );
}
