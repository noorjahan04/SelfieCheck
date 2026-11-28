import { formatReference, hasPermission } from '@selfiecheck/shared';
import type { StaffUser } from '../http/auth';
import type { Database, SubmissionRecord } from '../store/types';

function personOf(db: Readonly<Database>, userId: string | null) {
  const user = userId ? db.users.find((candidate) => candidate.id === userId) : undefined;
  return user ? { id: user.id, name: user.name } : null;
}

function riskOf(row: SubmissionRecord) {
  return row.riskLevel && row.riskScore !== null
    ? { level: row.riskLevel, score: row.riskScore, reasons: row.riskReasons }
    : null;
}

export function toListItem(db: Readonly<Database>, row: SubmissionRecord, staff: StaffUser) {
  return {
    id: row.id,
    reference: formatReference(row.sequence),
    firstName: row.firstName,
    lastName: row.lastName,
    status: row.status,
    submittedAt: row.submittedAt,
    risk: riskOf(row),
    wasSentBack: row.sendBackComment !== null,
    reviewDecision: row.reviewDecision,
    reviewedAt: row.reviewedAt,
    reviewer: personOf(db, row.reviewerId),
    isOwnDecision: row.reviewerId === staff.id,
  };
}

export function toDetail(db: Readonly<Database>, row: SubmissionRecord, staff: StaffUser) {
  const isOwnDecision = row.reviewerId === staff.id;
  const reviewer = personOf(db, row.reviewerId);
  const approver = personOf(db, row.approverId);
  return {
    ...toListItem(db, row, staff),
    email: row.email,
    phone: row.phone,
    createdAt: row.createdAt,
    linkExpiresAt: row.linkExpiresAt,
    selfieUrl: row.submittedAt ? `/api/submissions/${row.id}/selfie` : null,
    quality: {
      brightness: row.brightness,
      sharpness: row.sharpness,
      faceCount: row.faceCount,
      faceScore: row.faceScore,
      faceCovered: row.faceCovered,
      attempts: row.attempts,
    },
    review: reviewer
      ? {
          reviewer,
          decision: row.reviewDecision,
          reasonTags: row.reviewReasonTags,
          comment: row.reviewComment,
          acknowledgedRiskCodes: row.acknowledgedRiskCodes,
          reviewedAt: row.reviewedAt,
        }
      : null,
    approval: approver
      ? { approver, comment: row.approverComment, finalizedAt: row.finalizedAt }
      : null,
    sendBack: row.sendBackComment
      ? { comment: row.sendBackComment, by: personOf(db, row.sentBackById), at: row.sentBackAt }
      : null,
    availableActions: {
      canDecide: hasPermission(staff.roles, 'submission:decide') && row.status === 'SUBMITTED',
      canConfirm:
        hasPermission(staff.roles, 'submission:confirm') &&
        row.status === 'PENDING_APPROVAL' &&
        !isOwnDecision,
    },
  };
}

export interface QueueSummary {
  total: number;
  byRisk: Record<'LOW' | 'MEDIUM' | 'HIGH', number>;
  sentBack: number;
  ownDecisions: number;
  oldestSubmittedAt: Date | null;
}

export function summariseQueue(
  rows: readonly SubmissionRecord[],
  staff: StaffUser,
): QueueSummary {
  const summary: QueueSummary = {
    total: rows.length,
    byRisk: { LOW: 0, MEDIUM: 0, HIGH: 0 },
    sentBack: 0,
    ownDecisions: 0,
    oldestSubmittedAt: null,
  };
  for (const row of rows) {
    if (row.riskLevel) summary.byRisk[row.riskLevel] += 1;
    if (row.sendBackComment !== null) summary.sentBack += 1;
    if (row.reviewerId === staff.id) summary.ownDecisions += 1;
    if (
      row.submittedAt &&
      (!summary.oldestSubmittedAt || row.submittedAt < summary.oldestSubmittedAt)
    ) {
      summary.oldestSubmittedAt = row.submittedAt;
    }
  }
  return summary;
}
