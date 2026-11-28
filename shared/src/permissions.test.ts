import { describe, expect, it } from 'vitest';
import { hasPermission } from './permissions';

describe('hasPermission', () => {
  it('lets a reviewer open the review queue and record a first decision', () => {
    expect(hasPermission(['REVIEWER'], 'queue:review')).toBe(true);
    expect(hasPermission(['REVIEWER'], 'submission:decide')).toBe(true);
  });

  it('never lets a reviewer confirm or open the approval queue', () => {
    expect(hasPermission(['REVIEWER'], 'submission:confirm')).toBe(false);
    expect(hasPermission(['REVIEWER'], 'queue:approval')).toBe(false);
  });

  it('lets an approver confirm but not record the first decision', () => {
    expect(hasPermission(['APPROVER'], 'submission:confirm')).toBe(true);
    expect(hasPermission(['APPROVER'], 'queue:approval')).toBe(true);
    expect(hasPermission(['APPROVER'], 'submission:decide')).toBe(false);
    expect(hasPermission(['APPROVER'], 'queue:review')).toBe(false);
  });

  it('lets both roles view a submission and its history', () => {
    for (const role of ['REVIEWER', 'APPROVER'] as const) {
      expect(hasPermission([role], 'submission:view')).toBe(true);
      expect(hasPermission([role], 'submission:history')).toBe(true);
    }
  });

  it('gives nothing to someone without a role', () => {
    expect(hasPermission([], 'submission:view')).toBe(false);
  });

  it('combines permissions for a person holding both roles', () => {
    expect(hasPermission(['REVIEWER', 'APPROVER'], 'submission:decide')).toBe(true);
    expect(hasPermission(['REVIEWER', 'APPROVER'], 'submission:confirm')).toBe(true);
  });
});
