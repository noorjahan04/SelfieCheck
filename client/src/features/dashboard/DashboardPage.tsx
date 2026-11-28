import AddLinkIcon from '@mui/icons-material/AddLink';
import FactCheckIcon from '@mui/icons-material/FactCheckOutlined';
import HourglassTopIcon from '@mui/icons-material/HourglassTopOutlined';
import PriorityHighIcon from '@mui/icons-material/ErrorOutline';
import RateReviewIcon from '@mui/icons-material/RateReviewOutlined';
import ScheduleIcon from '@mui/icons-material/ScheduleOutlined';
import { Button, Grid, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { useCallback, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { makeStyles } from 'tss-react/mui';
import { NotAllowed } from '../../components/NotAllowed';
import { PageHeader } from '../../components/PageHeader';
import { ErrorState } from '../../components/PageState';
import { StatCard } from '../../components/StatCard';
import { formatWaiting, greetingFor } from '../../lib/format';
import { usePermission } from '../auth/usePermission';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { QueueSummaryCard } from './QueueSummaryCard';
import { fetchSummary } from './dashboardSlice';

const useStyles = makeStyles()((theme) => ({
  linkCard: {
    padding: theme.spacing(2.5, 3),
    borderRadius: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: theme.spacing(2),
  },
}));

function DashboardSkeleton() {
  return (
    <Grid container spacing={2.5} role="status" aria-label="Loading your dashboard">
      {[0, 1, 2, 3].map((key) => (
        <Grid item xs={12} sm={6} lg={3} key={key}>
          <Skeleton variant="rounded" height={92} />
        </Grid>
      ))}
      {[0, 1].map((key) => (
        <Grid item xs={12} md={6} key={key}>
          <Skeleton variant="rounded" height={300} />
        </Grid>
      ))}
    </Grid>
  );
}

export function DashboardPage() {
  const { classes } = useStyles();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { summary, status, error } = useAppSelector((state) => state.dashboard);
  const canCreateLink = usePermission('link:create');
  const load = useCallback(() => void dispatch(fetchSummary()), [dispatch]);

  useEffect(load, [load]);

  const firstName = user?.name.split(' ')[0] ?? '';
  const noQueues = summary !== null && summary.review === null && summary.approval === null;

  const renderBody = () => {
    if (status === 'failed') {
      return (
        <ErrorState
          title="We couldn't load your dashboard"
          message={error?.message ?? 'Please try again.'}
          onRetry={load}
        />
      );
    }
    if (!summary) return <DashboardSkeleton />;
    if (noQueues) return <NotAllowed />;
    const waiting = [summary.review, summary.approval].filter((queue) => queue !== null);
    const highRisk = waiting.reduce((sum, queue) => sum + queue.byRisk.HIGH, 0);
    const oldest = waiting
      .map((queue) => queue.oldestSubmittedAt)
      .filter((value): value is string => value !== null)
      .sort()[0];
    return (
      <Grid container spacing={2.5}>
        {summary.review && (
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              icon={<HourglassTopIcon />}
              value={summary.review.total}
              label="Waiting for review"
              tone="indigo"
            />
          </Grid>
        )}
        {summary.approval && (
          <Grid item xs={12} sm={6} lg={3}>
            <StatCard
              icon={<FactCheckIcon />}
              value={summary.approval.total}
              label="Waiting for confirmation"
              tone="sky"
            />
          </Grid>
        )}
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<PriorityHighIcon />}
            value={highRisk}
            label="High risk waiting"
            tone="red"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<ScheduleIcon />}
            value={oldest ? formatWaiting(oldest) : '—'}
            label="Longest wait"
            tone="amber"
          />
        </Grid>
        {summary.review && (
          <Grid item xs={12} md={6}>
            <QueueSummaryCard
              title="Review queue"
              icon={<RateReviewIcon />}
              summary={summary.review}
              waitingLabel="waiting for a first decision"
              extraFact={
                summary.review.sentBack > 0
                  ? `${summary.review.sentBack} sent back by an approver`
                  : null
              }
              to="/staff/review"
              actionLabel="Open review queue"
            />
          </Grid>
        )}
        {summary.approval && (
          <Grid item xs={12} md={6}>
            <QueueSummaryCard
              title="Approval queue"
              icon={<FactCheckIcon />}
              summary={summary.approval}
              waitingLabel="waiting for confirmation"
              extraFact={
                summary.approval.ownDecisions > 0
                  ? `${summary.approval.ownDecisions} are your own decisions, so someone else must confirm them`
                  : null
              }
              to="/staff/approval"
              actionLabel="Open approval queue"
            />
          </Grid>
        )}
        {canCreateLink && (
          <Grid item xs={12}>
            <Paper variant="outlined" className={classes.linkCard}>
              <div>
                <Typography variant="h2">Need a selfie from a customer?</Typography>
                <Typography color="text.secondary">
                  Create a personal link. It works once and expires soon.
                </Typography>
              </div>
              <Button
                component={RouterLink}
                to="/staff/links/new"
                variant="outlined"
                startIcon={<AddLinkIcon />}
              >
                New link
              </Button>
            </Paper>
          </Grid>
        )}
      </Grid>
    );
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title={`${greetingFor(new Date().getHours())}, ${firstName}`}
        subtitle="Here is what needs your attention today."
        onRefresh={load}
        refreshing={status === 'loading'}
      />
      {renderBody()}
    </Stack>
  );
}
