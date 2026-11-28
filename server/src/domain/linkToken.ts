import { createHash, randomBytes } from 'node:crypto';
import type { SubmissionStatus } from '@selfiecheck/shared';

export type LinkState = 'VALID' | 'USED' | 'EXPIRED';

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function generateLinkToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, tokenHash: hashToken(token) };
}

export function getLinkState(
  link: { status: SubmissionStatus; linkExpiresAt: Date },
  now: Date,
): LinkState {
  if (link.status === 'LINK_EXPIRED') return 'EXPIRED';
  if (link.status !== 'LINK_SENT') return 'USED';
  return link.linkExpiresAt.getTime() <= now.getTime() ? 'EXPIRED' : 'VALID';
}
