export const ROLES = ['REVIEWER', 'APPROVER'] as const;
export type Role = (typeof ROLES)[number];

export const SUBMISSION_STATUSES = [
  'LINK_SENT',
  'SUBMITTED',
  'PENDING_APPROVAL',
  'FINAL_APPROVED',
  'FINAL_REJECTED',
  'LINK_EXPIRED',
] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const RISK_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const DECISIONS = ['APPROVE', 'REJECT'] as const;
export type Decision = (typeof DECISIONS)[number];

export const APPROVAL_ACTIONS = ['CONFIRM', 'SEND_BACK'] as const;
export type ApprovalAction = (typeof APPROVAL_ACTIONS)[number];

export type RiskReason = {
  code: string;
  message: string;
  points: number;
};
