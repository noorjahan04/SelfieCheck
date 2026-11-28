import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { Box, Button, CircularProgress, Grid, Snackbar, Stack, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { makeStyles } from 'tss-react/mui';
import type { ApiError } from '../../api/http';
import type { ApprovalPayload, ReviewPayload } from '../../api/types';
import { MessagePage } from '../../components/MessagePage';
import { NotAllowed } from '../../components/NotAllowed';
import { ErrorState, LoadingState } from '../../components/PageState';
import { StatusChip } from '../../components/StatusChip';
import { fullName } from '../../lib/format';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { ApplicantDetails } from './ApplicantDetails';
import { ApprovalForm } from './ApprovalForm';
import { DecisionForm } from './DecisionForm';
import { HistoryTimeline } from './HistoryTimeline';
import { ReviewSummary } from './ReviewSummary';
import { RiskPanel } from './RiskPanel';
import { SelfieViewer } from './SelfieViewer';
import { StatusNotice } from './StatusNotice';
import {
  fetchHistory,
  fetchSubmission,
  recordDecision,
  respondToDecision,
} from './submissionSlice';

const FALLBACK_ERROR: ApiError = {
  status: null,
  code: 'UNEXPECTED',
  message: 'Something went wrong. Please try again.',
};

const useStyles = makeStyles()((theme) => ({
  selfieColumn: {
    [theme.breakpoints.up('md')]: { position: 'sticky', top: theme.spacing(2) },
  },
}));

export function SubmissionDetailPage() {
  const { classes } = useStyles();
  const { id = '' } = useParams();
  const dispatch = useAppDispatch();
  const { detail, history, action } = useAppSelector((state) => state.submission);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDetail = useCallback(() => void dispatch(fetchSubmission(id)), [dispatch, id]);
  const loadHistory = useCallback(() => void dispatch(fetchHistory(id)), [dispatch, id]);

  useEffect(() => {
    loadDetail();
    loadHistory();
  }, [loadDetail, loadHistory]);

  const afterAction = (failed: ApiError | null, successMessage: string) => {
    loadHistory();
    if (failed?.status === 409) loadDetail();
    if (!failed) setNotice(successMessage);
    return failed;
  };

  const handleDecision = async (payload: ReviewPayload) => {
    const result = await dispatch(recordDecision({ id, ...payload }));
    return afterAction(
      recordDecision.rejected.match(result) ? (result.payload ?? FALLBACK_ERROR) : null,
      'Decision saved. It now waits for a second person to confirm.',
    );
  };

  const handleApproval = async (payload: ApprovalPayload) => {
    const result = await dispatch(respondToDecision({ id, ...payload }));
    return afterAction(
      respondToDecision.rejected.match(result) ? (result.payload ?? FALLBACK_ERROR) : null,
      payload.action === 'CONFIRM'
        ? 'Decision confirmed. It is now final.'
        : 'Sent back to the reviewer with your comment.',
    );
  };

  const submission = detail.id === id ? detail.data : null;

  if (!submission) {
    if (detail.status === 'failed') {
      if (detail.error?.status === 403) return <NotAllowed />;
      if (detail.error?.status === 404) {
        return (
          <MessagePage
            icon={<SearchOffIcon fontSize="inherit" />}
            title="Submission not found"
            message="It may have been removed, or the link is wrong."
            actionLabel="Back to my queue"
            actionTo="/staff"
          />
        );
      }
      return (
        <ErrorState
          title="We couldn't load this submission"
          message={detail.error?.message ?? 'Please try again.'}
          onRetry={loadDetail}
        />
      );
    }
    return <LoadingState label="Loading submission…" />;
  }

  const name = fullName(submission);
  const submitting = action.status === 'loading';

  return (
    <Stack spacing={3}>
      <Box>
        <Button component={RouterLink} to="/staff" startIcon={<ArrowBackIcon />}>
          Back to queue
        </Button>
      </Box>
      <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
        <Typography variant="h1">
          {submission.reference} · {name}
        </Typography>
        <StatusChip status={submission.status} />
        {detail.status === 'loading' && <CircularProgress size={20} aria-label="Refreshing" />}
      </Stack>

      <Grid container spacing={3} alignItems="flex-start">
        <Grid item xs={12} md={5} className={classes.selfieColumn}>
          <SelfieViewer key={submission.id} url={submission.selfieUrl} alt={`Selfie of ${name}`} />
        </Grid>
        <Grid item xs={12} md={7}>
          <Stack spacing={2.5}>
            <StatusNotice submission={submission} />
            <RiskPanel risk={submission.risk} />
            {submission.availableActions.canDecide && submission.risk && (
              <DecisionForm
                key={`${submission.id}-${submission.status}`}
                risk={submission.risk}
                submitting={submitting}
                onSubmit={handleDecision}
              />
            )}
            {submission.review && <ReviewSummary review={submission.review} />}
            {submission.availableActions.canConfirm && submission.risk && submission.review && (
              <ApprovalForm
                key={`${submission.id}-${submission.status}`}
                riskLevel={submission.risk.level}
                reviewDecision={submission.review.decision}
                submitting={submitting}
                onSubmit={handleApproval}
              />
            )}
            <ApplicantDetails submission={submission} />
            <HistoryTimeline
              entries={history.data}
              status={history.status}
              error={history.error}
              onRetry={loadHistory}
            />
          </Stack>
        </Grid>
      </Grid>

      <Snackbar
        open={notice !== null}
        autoHideDuration={5000}
        onClose={() => setNotice(null)}
        message={notice}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Stack>
  );
}
