import { reasonTagsFor } from './reasonTags';
import type { ApprovalAction, Decision, RiskLevel } from './types';

export interface JustificationRule {
  reviewCommentMin: number;
  approverConfirmCommentMin: number;
  mustAddressEveryRisk: boolean;
}

export const JUSTIFICATION_RULES: Record<RiskLevel, JustificationRule> = {
  LOW: { reviewCommentMin: 10, approverConfirmCommentMin: 0, mustAddressEveryRisk: false },
  MEDIUM: { reviewCommentMin: 30, approverConfirmCommentMin: 0, mustAddressEveryRisk: false },
  HIGH: { reviewCommentMin: 80, approverConfirmCommentMin: 20, mustAddressEveryRisk: true },
};

export const SEND_BACK_COMMENT_MIN = 10;
export const COMMENT_MAX = 2000;

export interface ReviewInput {
  decision: Decision;
  reasonTags: string[];
  comment: string;
  acknowledgedRiskCodes: string[];
}

export interface ApprovalInput {
  action: ApprovalAction;
  comment: string;
}

export interface RiskContext {
  level: RiskLevel;
  reasonCodes: string[];
}

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

function commentError(comment: string, min: number): string | undefined {
  const length = comment.trim().length;
  if (length > COMMENT_MAX) return `Keep the comment under ${COMMENT_MAX} characters.`;
  if (length < min) return `Write at least ${min} characters (now ${length}).`;
  return undefined;
}

function withoutEmpty<Field extends string>(
  errors: Record<Field, string | undefined>,
): FieldErrors<Field> {
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  ) as FieldErrors<Field>;
}

export function validateReview(
  input: ReviewInput,
  risk: RiskContext,
): FieldErrors<keyof ReviewInput> {
  const rule = JUSTIFICATION_RULES[risk.level];
  const allowedTags = input.decision ? reasonTagsFor(input.decision).map((tag) => tag.id) : [];
  const missingRisks = rule.mustAddressEveryRisk
    ? risk.reasonCodes.filter((code) => !input.acknowledgedRiskCodes.includes(code))
    : [];

  return withoutEmpty({
    decision: input.decision ? undefined : 'Choose approve or reject.',
    reasonTags:
      input.reasonTags.length === 0
        ? 'Pick at least one reason.'
        : input.reasonTags.every((tag) => allowedTags.includes(tag))
          ? undefined
          : 'One of the reasons does not fit this decision.',
    comment: commentError(input.comment, rule.reviewCommentMin),
    acknowledgedRiskCodes:
      missingRisks.length > 0
        ? 'High risk: confirm you have addressed every risk reason in your comment.'
        : undefined,
  });
}

export function validateApproval(
  input: ApprovalInput,
  riskLevel: RiskLevel,
): FieldErrors<keyof ApprovalInput> {
  const min =
    input.action === 'SEND_BACK'
      ? SEND_BACK_COMMENT_MIN
      : JUSTIFICATION_RULES[riskLevel].approverConfirmCommentMin;

  return withoutEmpty({
    action: input.action ? undefined : 'Choose confirm or send back.',
    comment: commentError(input.comment, min),
  });
}
