import { Router } from 'express';
import { z } from 'zod';
import {
  APPROVAL_ACTIONS,
  COMMENT_MAX,
  DECISIONS,
  RISK_LEVELS,
  hasPermission,
  validateApproval,
  validateReview,
} from '@selfiecheck/shared';
import { store } from '../db';
import { assertCanConfirm, assertCanRecordDecision } from '../domain/workflow';
import { matchesSearch } from '../domain/search';
import { conflict, forbidden, notFound } from '../errors';
import { authenticate, currentStaff, requirePermission, type StaffUser } from '../http/auth';
import { handle, parse, rejectFieldErrors } from '../http/handle';
import { AUDIT_ACTIONS, recordAudit } from '../services/audit';
import { summariseQueue, toDetail, toListItem } from '../services/submissionView';
import { findSubmission } from '../store/records';
import type { Database, SubmissionRecord } from '../store/types';

const QUEUES = {
  review: { status: 'SUBMITTED', permission: 'queue:review' },
  approval: { status: 'PENDING_APPROVAL', permission: 'queue:approval' },
} as const;

const listQuerySchema = z.object({
  queue: z.enum(['review', 'approval']),
  search: z.string().trim().max(100).optional(),
  risk: z.enum(RISK_LEVELS).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(50).default(10),
});

const reviewSchema = z.object({
  decision: z.enum(DECISIONS, { message: 'Choose approve or reject.' }),
  reasonTags: z.array(z.string().max(40)).max(10),
  comment: z.string().max(COMMENT_MAX),
  acknowledgedRiskCodes: z.array(z.string().max(40)).max(20).default([]),
});

const approvalSchema = z.object({
  action: z.enum(APPROVAL_ACTIONS, { message: 'Choose confirm or send back.' }),
  comment: z.string().max(COMMENT_MAX).default(''),
});

const STALE_MESSAGE = 'Someone else just updated this submission. Refresh to see the latest.';

/** Newest first; the reference number breaks ties. */
function newestFirst(a: SubmissionRecord, b: SubmissionRecord): number {
  const byTime = (b.submittedAt?.getTime() ?? 0) - (a.submittedAt?.getTime() ?? 0);
  return byTime !== 0 ? byTime : b.sequence - a.sequence;
}

function inQueue(db: Readonly<Database>, queue: keyof typeof QUEUES): SubmissionRecord[] {
  return db.submissions.filter((row) => row.status === QUEUES[queue].status);
}

function loadDetail(id: string, staff: StaffUser) {
  return store.read((db) => {
    const row = findSubmission(db, id);
    if (!row) throw notFound('This submission does not exist.');
    return toDetail(db, row, staff);
  });
}

function loadForAction(id: string): SubmissionRecord {
  const submission = store.read((db) => findSubmission(db, id));
  if (!submission) throw notFound('This submission does not exist.');
  return submission;
}

export const submissionsRouter = Router();

submissionsRouter.get(
  '/',
  authenticate,
  handle(async (req, res) => {
    const staff = currentStaff(req);
    const query = parse(listQuerySchema, req.query);
    if (!hasPermission(staff.roles, QUEUES[query.queue].permission)) throw forbidden();

    const page = store.read((db) => {
      const matching = inQueue(db, query.queue)
        .filter((row) => !query.risk || row.riskLevel === query.risk)
        .filter((row) => matchesSearch(row, query.search))
        .sort(newestFirst);
      const start = (query.page - 1) * query.pageSize;
      return {
        items: matching
          .slice(start, start + query.pageSize)
          .map((row) => toListItem(db, row, staff)),
        total: matching.length,
      };
    });

    res.json({ ...page, page: query.page, pageSize: query.pageSize });
  }),
);

submissionsRouter.get(
  '/summary',
  authenticate,
  handle(async (req, res) => {
    const staff = currentStaff(req);
    const summaryFor = (queue: keyof typeof QUEUES) =>
      hasPermission(staff.roles, QUEUES[queue].permission)
        ? store.read((db) => summariseQueue(inQueue(db, queue), staff))
        : null;
    res.json({ review: summaryFor('review'), approval: summaryFor('approval') });
  }),
);

submissionsRouter.get(
  '/:id',
  requirePermission('submission:view'),
  handle(async (req, res) => {
    res.json(loadDetail(req.params.id, currentStaff(req)));
  }),
);

submissionsRouter.get(
  '/:id/selfie',
  requirePermission('submission:view'),
  handle(async (req, res) => {
    const submission = loadForAction(req.params.id);
    const selfie = submission.submittedAt ? store.readSelfie(submission.id) : null;
    if (!selfie) throw notFound('There is no selfie for this submission yet.');
    res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600' });
    res.send(selfie);
  }),
);

submissionsRouter.get(
  '/:id/history',
  requirePermission('submission:history'),
  handle(async (req, res) => {
    const submission = loadForAction(req.params.id);
    const entries = store.read((db) =>
      db.auditEntries
        .filter((entry) => entry.submissionId === submission.id)
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .map(({ id, actorType, actorName, action, reason, createdAt }) => ({
          id,
          actorType,
          actorName,
          action,
          reason,
          createdAt,
        })),
    );
    res.json({ entries });
  }),
);

submissionsRouter.post(
  '/:id/review',
  requirePermission('submission:decide'),
  handle(async (req, res) => {
    const staff = currentStaff(req);
    const input = parse(reviewSchema, req.body);
    const submission = loadForAction(req.params.id);
    assertCanRecordDecision(submission);
    rejectFieldErrors(
      validateReview(input, {
        level: submission.riskLevel ?? 'LOW',
        reasonCodes: submission.riskReasons.map((reason) => reason.code),
      }),
    );

    store.transaction(({ db }) => {
      const row = findSubmission(db, submission.id);
      if (row?.status !== 'SUBMITTED') throw conflict(STALE_MESSAGE);
      const comment = input.comment.trim();
      Object.assign(row, {
        status: 'PENDING_APPROVAL',
        reviewerId: staff.id,
        reviewDecision: input.decision,
        reviewReasonTags: input.reasonTags,
        reviewComment: comment,
        acknowledgedRiskCodes: input.acknowledgedRiskCodes,
        reviewedAt: new Date(),
      } satisfies Partial<SubmissionRecord>);
      recordAudit(
        db,
        row.id,
        { type: 'STAFF', staff },
        AUDIT_ACTIONS.decisionRecorded,
        `${input.decision === 'APPROVE' ? 'Approve' : 'Reject'}: ${comment}`,
      );
    });

    res.json(loadDetail(submission.id, staff));
  }),
);

submissionsRouter.post(
  '/:id/approval',
  requirePermission('submission:confirm'),
  handle(async (req, res) => {
    const staff = currentStaff(req);
    const input = parse(approvalSchema, req.body);
    const submission = loadForAction(req.params.id);
    assertCanConfirm(submission, staff.id);
    rejectFieldErrors(validateApproval(input, submission.riskLevel ?? 'LOW'));

    const comment = input.comment.trim() || null;

    store.transaction(({ db }) => {
      const row = findSubmission(db, submission.id);
      // Checked again inside the transaction so the second-person rule (R3) cannot be raced.
      if (row?.status !== 'PENDING_APPROVAL' || row.reviewerId === staff.id) {
        throw conflict(STALE_MESSAGE);
      }
      if (input.action === 'CONFIRM') {
        Object.assign(row, {
          status: row.reviewDecision === 'APPROVE' ? 'FINAL_APPROVED' : 'FINAL_REJECTED',
          approverId: staff.id,
          approverComment: comment,
          finalizedAt: new Date(),
        } satisfies Partial<SubmissionRecord>);
      } else {
        Object.assign(row, {
          status: 'SUBMITTED',
          sendBackComment: comment,
          sentBackById: staff.id,
          sentBackAt: new Date(),
          reviewerId: null,
          reviewDecision: null,
          reviewReasonTags: [],
          reviewComment: null,
          acknowledgedRiskCodes: [],
          reviewedAt: null,
        } satisfies Partial<SubmissionRecord>);
      }
      recordAudit(
        db,
        row.id,
        { type: 'STAFF', staff },
        input.action === 'CONFIRM' ? AUDIT_ACTIONS.decisionConfirmed : AUDIT_ACTIONS.sentBack,
        comment ?? undefined,
      );
    });

    res.json(loadDetail(submission.id, staff));
  }),
);
