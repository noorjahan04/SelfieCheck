import {
  Button,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useCallback, useEffect } from 'react';
import { makeStyles } from 'tss-react/mui';
import type { QueueName } from '../../api/types';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState } from '../../components/PageState';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { QueueCards } from './QueueCards';
import { QueueFilters } from './QueueFilters';
import { QueuePagination } from './QueuePagination';
import {
  clearFilters,
  fetchQueue,
  hasActiveFilters,
  setPage,
  setPageSize,
  setRisk,
  setSearch,
} from './queueSlice';
import { QueueTable } from './QueueTable';

const COPY: Record<QueueName, { title: string; intro: string; empty: string }> = {
  review: {
    title: 'Review queue',
    intro: 'Selfies waiting for a first decision. Newest first.',
    empty: 'No selfies are waiting for review right now.',
  },
  approval: {
    title: 'Approval queue',
    intro: 'First decisions waiting for a second person to confirm. Newest first.',
    empty: 'No decisions are waiting for confirmation right now.',
  },
};

const useStyles = makeStyles()((theme) => ({
  panel: { overflow: 'hidden', borderRadius: 14 },
  filters: {
    padding: theme.spacing(2),
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  progress: { height: 3 },
  skeletons: { padding: theme.spacing(2), display: 'grid', gap: theme.spacing(1.5) },
}));

function LoadingRows() {
  const { classes } = useStyles();
  return (
    <div className={classes.skeletons} role="status" aria-label="Loading submissions">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} variant="rounded" height={56} />
      ))}
    </div>
  );
}

export function QueuePage({ queue }: { queue: QueueName }) {
  const { classes } = useStyles();
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('md'));
  const dispatch = useAppDispatch();
  const { filters, page, pageSize, data, status, error } = useAppSelector(
    (state) => state.queues[queue],
  );
  const copy = COPY[queue];

  const load = useCallback(() => void dispatch(fetchQueue(queue)), [dispatch, queue]);

  useEffect(load, [load, filters.search, filters.risk, page, pageSize]);

  const renderBody = () => {
    if (status === 'failed') {
      return (
        <ErrorState
          title="We couldn't load the queue"
          message={error?.message ?? 'Please try again.'}
          onRetry={load}
        />
      );
    }
    if (!data) return <LoadingRows />;
    if (data.items.length === 0) {
      return hasActiveFilters(filters) ? (
        <EmptyState
          title="No submissions match your filters"
          message="Try a different name or reference, or another risk level."
          action={
            <Button variant="contained" onClick={() => dispatch(clearFilters({ queue }))}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="All caught up"
          message={copy.empty}
          action={<Button onClick={load}>Refresh</Button>}
        />
      );
    }
    return (
      <>
        {compact ? (
          <QueueCards queue={queue} items={data.items} />
        ) : (
          <QueueTable queue={queue} items={data.items} />
        )}
        <QueuePagination
          total={data.total}
          page={page}
          pageSize={pageSize}
          onPageChange={(next) => dispatch(setPage({ queue, page: next }))}
          onPageSizeChange={(next) => dispatch(setPageSize({ queue, pageSize: next }))}
        />
      </>
    );
  };

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title={copy.title}
        subtitle={copy.intro}
        badge={data && status !== 'failed' ? `${data.total} waiting` : null}
        onRefresh={load}
        refreshing={status === 'loading'}
      />
      <Paper variant="outlined" className={classes.panel}>
        <div className={classes.filters}>
          <QueueFilters
            filters={filters}
            onSearchChange={(search) => dispatch(setSearch({ queue, search }))}
            onRiskChange={(risk) => dispatch(setRisk({ queue, risk }))}
            onClear={() => dispatch(clearFilters({ queue }))}
          />
        </div>
        {status === 'loading' && data ? (
          <LinearProgress className={classes.progress} aria-label="Updating list" />
        ) : (
          <div className={classes.progress} />
        )}
        {renderBody()}
      </Paper>
    </Stack>
  );
}

export function ReviewQueuePage() {
  return <QueuePage key="review" queue="review" />;
}

export function ApprovalQueuePage() {
  return <QueuePage key="approval" queue="approval" />;
}
