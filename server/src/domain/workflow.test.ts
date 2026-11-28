import { describe, expect, it } from 'vitest';
import type { SubmissionStatus } from '@selfiecheck/shared';
import { AppError } from '../errors';
import { assertCanConfirm, assertCanRecordDecision, canTransition } from './workflow';

const reviewerId = 'reviewer-1';
const approverId = 'approver-1';

const expectError = (fn: () => void, status: number) => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).status).toBe(status);
    return;
  }
  throw new Error('Expected an AppError');
};

describe('canTransition', () => {
  it('allows only the moves in the status diagram', () => {
    expect(canTransition('LINK_SENT', 'SUBMITTED')).toBe(true);
    expect(canTransition('LINK_SENT', 'LINK_EXPIRED')).toBe(true);
    expect(canTransition('SUBMITTED', 'PENDING_APPROVAL')).toBe(true);
    expect(canTransition('PENDING_APPROVAL', 'FINAL_APPROVED')).toBe(true);
    expect(canTransition('PENDING_APPROVAL', 'FINAL_REJECTED')).toBe(true);
    expect(canTransition('PENDING_APPROVAL', 'SUBMITTED')).toBe(true);
  });

  it('blocks skipping the second person', () => {
    expect(canTransition('SUBMITTED', 'FINAL_APPROVED')).toBe(false);
    expect(canTransition('SUBMITTED', 'FINAL_REJECTED')).toBe(false);
  });

  it('never moves out of a final status', () => {
    const finals: SubmissionStatus[] = ['FINAL_APPROVED', 'FINAL_REJECTED', 'LINK_EXPIRED'];
    const all: SubmissionStatus[] = [
      'LINK_SENT',
      'SUBMITTED',
      'PENDING_APPROVAL',
      'FINAL_APPROVED',
      'FINAL_REJECTED',
      'LINK_EXPIRED',
    ];
    for (const from of finals) {
      for (const to of all) expect(canTransition(from, to)).toBe(false);
    }
  });
});

describe('assertCanRecordDecision', () => {
  it('allows a first decision on a submitted selfie', () => {
    expect(() => assertCanRecordDecision({ status: 'SUBMITTED' })).not.toThrow();
  });

  it('refuses when a decision is already waiting for confirmation', () => {
    expectError(() => assertCanRecordDecision({ status: 'PENDING_APPROVAL' }), 409);
  });

  it('refuses to change a final decision', () => {
    expectError(() => assertCanRecordDecision({ status: 'FINAL_APPROVED' }), 409);
    expectError(() => assertCanRecordDecision({ status: 'FINAL_REJECTED' }), 409);
  });
});

describe('assertCanConfirm', () => {
  const pending = { status: 'PENDING_APPROVAL' as const, reviewerId };

  it('lets a different person confirm', () => {
    expect(() => assertCanConfirm(pending, approverId)).not.toThrow();
  });

  it('never lets the person who made the first decision confirm it', () => {
    expectError(() => assertCanConfirm(pending, reviewerId), 403);
  });

  it('refuses when nothing is waiting for confirmation', () => {
    expectError(() => assertCanConfirm({ status: 'SUBMITTED', reviewerId: null }, approverId), 409);
  });

  it('refuses to change a final decision', () => {
    expectError(() => assertCanConfirm({ status: 'FINAL_APPROVED', reviewerId }, approverId), 409);
  });
});
