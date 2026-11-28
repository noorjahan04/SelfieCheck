import { describe, expect, it } from 'vitest';
import {
  JUSTIFICATION_RULES,
  SEND_BACK_COMMENT_MIN,
  validateApproval,
  validateReview,
  type ReviewInput,
} from './justification';

const text = (length: number) => 'x'.repeat(length);

const baseReview = (overrides: Partial<ReviewInput> = {}): ReviewInput => ({
  decision: 'APPROVE',
  reasonTags: ['CLEAR_FACE'],
  comment: text(JUSTIFICATION_RULES.LOW.reviewCommentMin),
  acknowledgedRiskCodes: [],
  ...overrides,
});

describe('justification rules', () => {
  it('needs longer comments as risk goes up', () => {
    expect(JUSTIFICATION_RULES.MEDIUM.reviewCommentMin).toBeGreaterThan(
      JUSTIFICATION_RULES.LOW.reviewCommentMin,
    );
    expect(JUSTIFICATION_RULES.HIGH.reviewCommentMin).toBeGreaterThan(
      JUSTIFICATION_RULES.MEDIUM.reviewCommentMin,
    );
  });
});

describe('validateReview', () => {
  const lowRisk = { level: 'LOW' as const, reasonCodes: [] };

  it('accepts a low risk decision with a reason and a short comment', () => {
    expect(validateReview(baseReview(), lowRisk)).toEqual({});
  });

  it('requires a decision', () => {
    const input = { ...baseReview(), decision: undefined } as unknown as ReviewInput;
    expect(validateReview(input, lowRisk).decision).toBeDefined();
  });

  it('requires at least one reason tag', () => {
    expect(validateReview(baseReview({ reasonTags: [] }), lowRisk).reasonTags).toBeDefined();
  });

  it('rejects a reason tag that does not match the decision', () => {
    const errors = validateReview(baseReview({ reasonTags: ['DUPLICATE'] }), lowRisk);
    expect(errors.reasonTags).toBeDefined();
  });

  it('rejects unknown reason tags', () => {
    expect(
      validateReview(baseReview({ reasonTags: ['MADE_UP'] }), lowRisk).reasonTags,
    ).toBeDefined();
  });

  it('ignores surrounding spaces when counting comment length', () => {
    const comment = `   ${text(JUSTIFICATION_RULES.LOW.reviewCommentMin - 1)}   `;
    expect(validateReview(baseReview({ comment }), lowRisk).comment).toBeDefined();
  });

  it('asks for a longer comment on medium risk', () => {
    const medium = { level: 'MEDIUM' as const, reasonCodes: ['FAST_SUBMIT'] };
    const short = baseReview({ comment: text(JUSTIFICATION_RULES.MEDIUM.reviewCommentMin - 1) });
    const enough = baseReview({ comment: text(JUSTIFICATION_RULES.MEDIUM.reviewCommentMin) });
    expect(validateReview(short, medium).comment).toBeDefined();
    expect(validateReview(enough, medium)).toEqual({});
  });

  describe('high risk', () => {
    const high = { level: 'HIGH' as const, reasonCodes: ['DUPLICATE_SELFIE', 'MANY_FROM_IP'] };
    const detailed = text(JUSTIFICATION_RULES.HIGH.reviewCommentMin);

    it('needs a detailed comment', () => {
      const input = baseReview({
        comment: text(JUSTIFICATION_RULES.HIGH.reviewCommentMin - 1),
        acknowledgedRiskCodes: high.reasonCodes,
      });
      expect(validateReview(input, high).comment).toBeDefined();
    });

    it('needs every risk reason to be addressed', () => {
      const input = baseReview({ comment: detailed, acknowledgedRiskCodes: ['DUPLICATE_SELFIE'] });
      expect(validateReview(input, high).acknowledgedRiskCodes).toBeDefined();
    });

    it('accepts a detailed comment that addresses every risk reason', () => {
      const input = baseReview({ comment: detailed, acknowledgedRiskCodes: high.reasonCodes });
      expect(validateReview(input, high)).toEqual({});
    });
  });
});

describe('validateApproval', () => {
  it('lets an approver confirm low or medium risk with no comment', () => {
    expect(validateApproval({ action: 'CONFIRM', comment: '' }, 'LOW')).toEqual({});
    expect(validateApproval({ action: 'CONFIRM', comment: '' }, 'MEDIUM')).toEqual({});
  });

  it('needs a comment to confirm high risk', () => {
    expect(validateApproval({ action: 'CONFIRM', comment: '' }, 'HIGH').comment).toBeDefined();
    const comment = text(JUSTIFICATION_RULES.HIGH.approverConfirmCommentMin);
    expect(validateApproval({ action: 'CONFIRM', comment }, 'HIGH')).toEqual({});
  });

  it('always needs a comment to send back', () => {
    for (const level of ['LOW', 'MEDIUM', 'HIGH'] as const) {
      expect(validateApproval({ action: 'SEND_BACK', comment: '  ' }, level).comment).toBeDefined();
    }
    const comment = text(SEND_BACK_COMMENT_MIN);
    expect(validateApproval({ action: 'SEND_BACK', comment }, 'LOW')).toEqual({});
  });
});
