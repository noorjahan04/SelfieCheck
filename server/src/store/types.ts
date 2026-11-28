import type {
  Decision,
  RiskLevel,
  RiskReason,
  Role,
  SubmissionStatus,
} from '@selfiecheck/shared';

export type ActorType = 'CUSTOMER' | 'STAFF' | 'SYSTEM';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  roles: Role[];
  createdAt: Date;
}

export interface SubmissionRecord {
  id: string;
  sequence: number;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  status: SubmissionStatus;
  createdAt: Date;

  linkTokenHash: string;
  linkExpiresAt: Date;
  linkOpenedAt: Date | null;

  submittedAt: Date | null;
  selfieHash: string | null;
  brightness: number | null;
  sharpness: number | null;
  faceCount: number | null;
  faceScore: number | null;
  faceCovered: boolean | null;
  attempts: number;
  clientIp: string | null;

  riskScore: number | null;
  riskLevel: RiskLevel | null;
  riskReasons: RiskReason[];

  reviewerId: string | null;
  reviewDecision: Decision | null;
  reviewReasonTags: string[];
  reviewComment: string | null;
  acknowledgedRiskCodes: string[];
  reviewedAt: Date | null;

  approverId: string | null;
  approverComment: string | null;
  finalizedAt: Date | null;

  sendBackComment: string | null;
  sentBackById: string | null;
  sentBackAt: Date | null;
}

export interface AuditRecord {
  id: string;
  submissionId: string;
  actorType: ActorType;
  actorId: string | null;
  actorName: string;
  action: string;
  reason: string | null;
  createdAt: Date;
}

export interface Database {
  version: 1;
  lastSequence: number;
  users: UserRecord[];
  submissions: SubmissionRecord[];
  auditEntries: AuditRecord[];
}
