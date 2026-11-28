import { randomUUID } from 'node:crypto';
import type { Database, SubmissionRecord } from './types';

export interface NewApplicant {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
}

/** Adds a fresh "link sent" submission and gives it the next reference number. */
export function addSubmission(
  db: Database,
  applicant: NewApplicant,
  link: { tokenHash: string; expiresAt: Date },
  createdAt = new Date(),
): SubmissionRecord {
  db.lastSequence += 1;
  const record: SubmissionRecord = {
    id: randomUUID(),
    sequence: db.lastSequence,
    firstName: applicant.firstName,
    lastName: applicant.lastName,
    email: applicant.email ?? null,
    phone: applicant.phone ?? null,
    status: 'LINK_SENT',
    createdAt,
    linkTokenHash: link.tokenHash,
    linkExpiresAt: link.expiresAt,
    linkOpenedAt: null,
    submittedAt: null,
    selfieHash: null,
    brightness: null,
    sharpness: null,
    faceCount: null,
    faceScore: null,
    faceCovered: null,
    attempts: 0,
    clientIp: null,
    riskScore: null,
    riskLevel: null,
    riskReasons: [],
    reviewerId: null,
    reviewDecision: null,
    reviewReasonTags: [],
    reviewComment: null,
    acknowledgedRiskCodes: [],
    reviewedAt: null,
    approverId: null,
    approverComment: null,
    finalizedAt: null,
    sendBackComment: null,
    sentBackById: null,
    sentBackAt: null,
  };
  db.submissions.push(record);
  return record;
}

export function findSubmission(db: Readonly<Database>, id: string): SubmissionRecord | undefined {
  return db.submissions.find((submission) => submission.id === id);
}
