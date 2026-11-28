import { randomUUID } from 'node:crypto';
import type { StaffUser } from '../http/auth';
import type { ActorType, Database } from '../store/types';

export const AUDIT_ACTIONS = {
  linkCreated: 'LINK_CREATED',
  linkExpired: 'LINK_EXPIRED',
  selfieSubmitted: 'SELFIE_SUBMITTED',
  decisionRecorded: 'DECISION_RECORDED',
  decisionConfirmed: 'DECISION_CONFIRMED',
  sentBack: 'SENT_BACK',
} as const;

type Actor =
  | { type: 'STAFF'; staff: StaffUser }
  | { type: Exclude<ActorType, 'STAFF'>; name: string };

/**
 * Adds one line to the history of a submission (rule R8: who, what, when, why).
 * This is the only function that writes audit entries, and nothing edits or deletes them.
 */
export function recordAudit(
  db: Database,
  submissionId: string,
  actor: Actor,
  action: (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS],
  reason?: string,
  createdAt = new Date(),
): void {
  db.auditEntries.push({
    id: randomUUID(),
    submissionId,
    action,
    reason: reason ?? null,
    actorType: actor.type,
    actorId: actor.type === 'STAFF' ? actor.staff.id : null,
    actorName: actor.type === 'STAFF' ? actor.staff.name : actor.name,
    createdAt,
  });
}
