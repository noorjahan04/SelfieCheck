import { describe, expect, it } from 'vitest';
import { generateLinkToken, getLinkState, hashToken } from './linkToken';

const now = new Date('2026-11-27T10:00:00Z');
const inFuture = new Date('2026-11-27T10:30:00Z');
const inPast = new Date('2026-11-27T09:59:59Z');

describe('generateLinkToken', () => {
  it('creates a long random token that differs every time', () => {
    const first = generateLinkToken();
    const second = generateLinkToken();
    expect(first.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first.token).not.toBe(second.token);
  });

  it('stores only a hash, never the token itself', () => {
    const { token, tokenHash } = generateLinkToken();
    expect(tokenHash).not.toContain(token);
    expect(tokenHash).toBe(hashToken(token));
  });
});

describe('getLinkState', () => {
  it('is valid when unused and not expired', () => {
    expect(getLinkState({ status: 'LINK_SENT', linkExpiresAt: inFuture }, now)).toBe('VALID');
  });

  it('is used once a selfie has been submitted', () => {
    for (const status of ['SUBMITTED', 'PENDING_APPROVAL', 'FINAL_APPROVED'] as const) {
      expect(getLinkState({ status, linkExpiresAt: inFuture }, now)).toBe('USED');
    }
  });

  it('is expired after the time limit', () => {
    expect(getLinkState({ status: 'LINK_SENT', linkExpiresAt: inPast }, now)).toBe('EXPIRED');
  });

  it('is expired exactly at the time limit', () => {
    expect(getLinkState({ status: 'LINK_SENT', linkExpiresAt: now }, now)).toBe('EXPIRED');
  });

  it('stays expired once marked expired', () => {
    expect(getLinkState({ status: 'LINK_EXPIRED', linkExpiresAt: inFuture }, now)).toBe('EXPIRED');
  });
});
