import { Alert, AlertTitle } from '@mui/material';
import type { SubmissionDetail } from '../../api/types';
import { formatDateTime } from '../../lib/format';

export function StatusNotice({ submission }: { submission: SubmissionDetail }) {
  const { status, sendBack, approval, availableActions, isOwnDecision } = submission;

  if (status === 'FINAL_APPROVED' || status === 'FINAL_REJECTED') {
    const approved = status === 'FINAL_APPROVED';
    return (
      <Alert severity={approved ? 'success' : 'error'}>
        <AlertTitle>Final decision: {approved ? 'approved' : 'rejected'}</AlertTitle>
        Confirmed by {approval?.approver.name} on {formatDateTime(approval?.finalizedAt)}. A final
        decision cannot be changed.
        {approval?.comment && <div>Comment: {approval.comment}</div>}
      </Alert>
    );
  }
  if (status === 'SUBMITTED' && sendBack) {
    return (
      <Alert severity="warning">
        <AlertTitle>Sent back by {sendBack.by?.name ?? 'an approver'}</AlertTitle>
        {sendBack.comment}
      </Alert>
    );
  }
  if (status === 'PENDING_APPROVAL' && !availableActions.canConfirm) {
    return (
      <Alert severity="info">
        {isOwnDecision
          ? 'You made the first decision, so a different person must confirm it.'
          : 'Waiting for an approver to confirm the first decision.'}
      </Alert>
    );
  }
  if (status === 'SUBMITTED' && !availableActions.canDecide) {
    return <Alert severity="info">Waiting for a reviewer to make the first decision.</Alert>;
  }
  if (status === 'LINK_SENT') {
    return <Alert severity="info">Waiting for the customer to send a selfie.</Alert>;
  }
  if (status === 'LINK_EXPIRED') {
    return <Alert severity="info">The link expired before a selfie was sent.</Alert>;
  }
  return null;
}
