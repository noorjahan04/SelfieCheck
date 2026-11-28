import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Button,
  Chip,
  Link,
  Stack,
  Tooltip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { makeStyles } from 'tss-react/mui';
import type { QueueName, SubmissionListItem } from '../../api/types';
import { ApplicantAvatar } from '../../components/ApplicantAvatar';
import { RiskBadge } from '../../components/RiskBadge';
import { formatDateTime, fullName } from '../../lib/format';

const useStyles = makeStyles()(() => ({
  row: { cursor: 'pointer' },
  reasonChip: {
    maxWidth: 300,
    background: '#f2f6f4',
    border: '1px solid #dfe7e3',
    fontWeight: 500,
  },
}));

/** What the risk check found (first reason, then "+N"), plus any queue notes. */
function WhyCell({ item, queue }: { item: SubmissionListItem; queue: QueueName }) {
  const { classes } = useStyles();
  const [first, ...rest] = item.risk?.reasons ?? [];
  return (
    <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
      {first ? (
        <Tooltip title={item.risk?.reasons.map((reason) => reason.message).join(' • ') ?? ''}>
          <Chip size="small" className={classes.reasonChip} label={first.message} />
        </Tooltip>
      ) : (
        '—'
      )}
      {rest.length > 0 && <Chip size="small" variant="outlined" label={`+${rest.length} more`} />}
      {queue === 'review' && item.wasSentBack && (
        <Chip size="small" color="warning" variant="outlined" label="Sent back" />
      )}
      {queue === 'approval' && item.isOwnDecision && (
        <Chip size="small" variant="outlined" label="Your decision" />
      )}
    </Stack>
  );
}

export function QueueTable({ queue, items }: { queue: QueueName; items: SubmissionListItem[] }) {
  const { classes } = useStyles();
  const navigate = useNavigate();

  return (
    <TableContainer>
      <Table aria-label={queue === 'review' ? 'Review queue' : 'Approval queue'}>
        <TableHead>
          <TableRow>
            <TableCell>Reference</TableCell>
            <TableCell>Applicant</TableCell>
            <TableCell>Submitted</TableCell>
            <TableCell>Risk</TableCell>
            <TableCell>Why</TableCell>
            {queue === 'approval' && <TableCell>First decision</TableCell>}
            <TableCell align="right">Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => (
            <TableRow
              key={item.id}
              hover
              className={classes.row}
              onClick={() => navigate(`/staff/submissions/${item.id}`)}
            >
              <TableCell>
                <Link
                  component={RouterLink}
                  to={`/staff/submissions/${item.id}`}
                  onClick={(event) => event.stopPropagation()}
                  fontWeight={600}
                >
                  {item.reference}
                </Link>
              </TableCell>
              <TableCell>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <ApplicantAvatar firstName={item.firstName} lastName={item.lastName} />
                  <Typography variant="body2" fontWeight={600}>
                    {fullName(item)}
                  </Typography>
                </Stack>
              </TableCell>
              <TableCell>{formatDateTime(item.submittedAt)}</TableCell>
              <TableCell>
                {item.risk ? <RiskBadge level={item.risk.level} score={item.risk.score} /> : '—'}
              </TableCell>
              <TableCell>
                <WhyCell item={item} queue={queue} />
              </TableCell>
              {queue === 'approval' && (
                <TableCell>
                  {item.reviewDecision === 'APPROVE' ? 'Approve' : 'Reject'}
                  <Typography variant="body2" color="text.secondary">
                    by {item.reviewer?.name}
                  </Typography>
                </TableCell>
              )}
              <TableCell align="right">
                <Button
                  component={RouterLink}
                  to={`/staff/submissions/${item.id}`}
                  onClick={(event) => event.stopPropagation()}
                  size="small"
                  variant="outlined"
                  startIcon={<VisibilityOutlinedIcon />}
                  aria-label={`${queue === 'review' ? 'Review' : 'Confirm'} ${item.reference}`}
                >
                  {queue === 'review' ? 'Review' : 'Confirm'}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
