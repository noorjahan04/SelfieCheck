import type { SubmissionStatus } from '@selfiecheck/shared';
import { AppError, conflict } from '../errors';

const ALLOWED_TRANSITIONS: Record<SubmissionStatus, readonly SubmissionStatus[]> = {
  LINK_SENT: ['SUBMITTED', 'LINK_EXPIRED'],
  SUBMITTED: ['PENDING_APPROVAL'],
  PENDING_APPROVAL: ['FINAL_APPROVED', 'FINAL_REJECTED', 'SUBMITTED'],
  FINAL_APPROVED: [],
  FINAL_REJECTED: [],
  LINK_EXPIRED: [],
};

export function canTransition(from: SubmissionStatus, to: SubmissionStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isFinal(status: SubmissionStatus): boolean {
  return ALLOWED_TRANSITIONS[status].length === 0;
}

export function assertCanRecordDecision(submission: { status: SubmissionStatus }): void {
  if (!canTransition(submission.status, 'PENDING_APPROVAL')) {
    throw conflict(
      isFinal(submission.status)
        ? 'This submission already has a final decision and cannot be changed.'
        : 'This submission is not waiting for a first decision.',
    );
  }
}

export function assertCanConfirm(
  submission: { status: SubmissionStatus; reviewerId: string | null },
  approverId: string,
): void {
  if (!canTransition(submission.status, 'FINAL_APPROVED')) {
    throw conflict(
      isFinal(submission.status)
        ? 'This submission already has a final decision and cannot be changed.'
        : 'This submission is not waiting for confirmation.',
    );
  }
  if (submission.reviewerId === approverId) {
    throw new AppError(
      403,
      'SAME_PERSON',
      'You made the first decision on this submission, so a different person must confirm it.',
    );
  }
}
