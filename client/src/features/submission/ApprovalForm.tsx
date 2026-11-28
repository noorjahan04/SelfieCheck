import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  JUSTIFICATION_RULES,
  SEND_BACK_COMMENT_MIN,
  validateApproval,
  type ApprovalAction,
  type Decision,
  type RiskLevel,
} from '@selfiecheck/shared';
import { useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { makeStyles } from 'tss-react/mui';
import type { ApiError } from '../../api/http';
import type { ApprovalPayload } from '../../api/types';
import { toResolverResult } from '../../lib/forms';

interface ApprovalFormValues {
  action: ApprovalAction;
  comment: string;
}

interface ApprovalFormProps {
  riskLevel: RiskLevel;
  reviewDecision: Decision;
  submitting: boolean;
  onSubmit: (payload: ApprovalPayload) => Promise<ApiError | null>;
}

const useStyles = makeStyles()((theme) => ({
  root: { padding: theme.spacing(2.5) },
}));

export function ApprovalForm({
  riskLevel,
  reviewDecision,
  submitting,
  onSubmit,
}: ApprovalFormProps) {
  const { classes } = useStyles();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmMin = JUSTIFICATION_RULES[riskLevel].approverConfirmCommentMin;
  const outcome = reviewDecision === 'APPROVE' ? 'approved' : 'rejected';

  const resolver: Resolver<ApprovalFormValues> = (values) =>
    toResolverResult(values, validateApproval(values, riskLevel));

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ApprovalFormValues>({
    resolver,
    defaultValues: { action: 'CONFIRM', comment: '' },
  });

  const send = async (values: ApprovalFormValues) => {
    setConfirmOpen(false);
    const error = await onSubmit(values);
    if (!error) return;
    if (error.fieldErrors?.comment) {
      setError('comment', { type: 'server', message: error.fieldErrors.comment });
    } else {
      setError('root', { type: 'server', message: error.message });
    }
  };

  const start = (action: ApprovalAction) => {
    setValue('action', action);
    void handleSubmit(action === 'CONFIRM' ? () => setConfirmOpen(true) : send)();
  };

  return (
    <Paper
      variant="outlined"
      className={classes.root}
      component="section"
      aria-labelledby="approval-title"
    >
      <Stack spacing={2.5}>
        <div>
          <Typography variant="h2" id="approval-title" gutterBottom>
            Confirm or send back
          </Typography>
          <Alert severity={riskLevel === 'HIGH' ? 'warning' : 'info'}>
            {riskLevel === 'HIGH'
              ? `High risk: add a comment of at least ${confirmMin} characters even to confirm.`
              : 'You can confirm without a comment.'}{' '}
            Sending back always needs a comment of at least {SEND_BACK_COMMENT_MIN} characters, and
            the reviewer will see it.
          </Alert>
        </div>

        <TextField
          label="Comment"
          multiline
          minRows={3}
          error={Boolean(errors.comment)}
          helperText={errors.comment?.message}
          {...register('comment')}
        />

        {errors.root && (
          <Alert severity="error" role="alert">
            {errors.root.message}
          </Alert>
        )}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Button
            variant="contained"
            size="large"
            disabled={submitting}
            onClick={() => start('CONFIRM')}
          >
            Confirm: {outcome}
          </Button>
          <Button
            variant="outlined"
            size="large"
            disabled={submitting}
            onClick={() => start('SEND_BACK')}
          >
            Send back to reviewer
          </Button>
        </Stack>
      </Stack>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Make this decision final?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            The submission will be final: {outcome}. A final decision cannot be changed later.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => void handleSubmit(send)()} autoFocus>
            Yes, make it final
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
