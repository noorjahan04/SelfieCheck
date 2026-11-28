import type {
  ApprovalAction,
  Decision,
  RiskLevel,
  RiskReason,
  Role,
  SubmissionStatus,
} from '@selfiecheck/shared';

export type QueueName = 'review' | 'approval';

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  roles: Role[];
}

export interface PersonRef {
  id: string;
  name: string;
}

export interface Risk {
  level: RiskLevel;
  score: number;
  reasons: RiskReason[];
}

export interface SubmissionListItem {
  id: string;
  reference: string;
  firstName: string;
  lastName: string;
  status: SubmissionStatus;
  submittedAt: string | null;
  risk: Risk | null;
  wasSentBack: boolean;
  reviewDecision: Decision | null;
  reviewedAt: string | null;
  reviewer: PersonRef | null;
  isOwnDecision: boolean;
}

export interface SubmissionDetail extends SubmissionListItem {
  email: string | null;
  phone: string | null;
  createdAt: string;
  linkExpiresAt: string;
  selfieUrl: string | null;
  quality: {
    brightness: number | null;
    sharpness: number | null;
    faceCount: number | null;
    faceScore: number | null;
    faceCovered: boolean | null;
    attempts: number;
  };
  review: {
    reviewer: PersonRef;
    decision: Decision;
    reasonTags: string[];
    comment: string;
    acknowledgedRiskCodes: string[];
    reviewedAt: string;
  } | null;
  approval: { approver: PersonRef; comment: string | null; finalizedAt: string } | null;
  sendBack: { comment: string; by: PersonRef | null; at: string } | null;
  availableActions: { canDecide: boolean; canConfirm: boolean };
}

export interface QueueSummary {
  total: number;
  byRisk: Record<RiskLevel, number>;
  sentBack: number;
  ownDecisions: number;
  oldestSubmittedAt: string | null;
}

/** A queue is null when the signed-in role is not allowed to see it. */
export interface DashboardSummary {
  review: QueueSummary | null;
  approval: QueueSummary | null;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface QueueQuery {
  queue: QueueName;
  search: string;
  risk: RiskLevel | '';
  page: number;
  pageSize: number;
}

export interface AuditEntry {
  id: string;
  actorType: 'CUSTOMER' | 'STAFF' | 'SYSTEM';
  actorName: string;
  action: string;
  reason: string | null;
  createdAt: string;
}

export interface ReviewPayload {
  decision: Decision;
  reasonTags: string[];
  comment: string;
  acknowledgedRiskCodes: string[];
}

export interface ApprovalPayload {
  action: ApprovalAction;
  comment: string;
}

export interface NewLinkPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface CreatedLink {
  id: string;
  reference: string;
  url: string;
  expiresAt: string;
}

export interface LinkInfo {
  firstName: string;
  expiresAt: string;
}
