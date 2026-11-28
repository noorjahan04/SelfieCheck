import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { formatReference } from '@selfiecheck/shared';
import { config } from '../config';
import { hammingDistance } from '../domain/imageHash';
import { generateLinkToken } from '../domain/linkToken';
import { scoreRisk, type RiskSignals } from '../domain/risk';
import { AUDIT_ACTIONS, recordAudit } from '../services/audit';
import { prepareSelfie } from '../services/selfie';
import type { JsonStore } from '../store/jsonStore';
import { addSubmission } from '../store/records';
import type { Database, SubmissionRecord, UserRecord } from '../store/types';
import { APPLICANTS, DEMO_ACCOUNTS, FRESH_LINK_PEOPLE } from './demoData';
import { syntheticSelfie } from './syntheticSelfie';

type Users = Record<string, UserRecord>;

const MINUTE = 60 * 1000;

const BEHAVIOUR: Partial<RiskSignals>[] = [
  {},
  { secondsToSubmit: 4 },
  {},
  { attempts: 6 },
  {},
  { faceCount: null },
  {},
  {},
  { secondsToSubmit: 5, attempts: 7 },
  {},
  {},
  { recentFromSameIp: 6 },
  {},
  {},
  {},
  {},
  {},
  {},
];

function createUsers(db: Database): Users {
  for (const { password, ...account } of DEMO_ACCOUNTS) {
    db.users.push({
      id: randomUUID(),
      ...account,
      passwordHash: bcrypt.hashSync(password, 10),
      createdAt: new Date(),
    });
  }
  return Object.fromEntries(db.users.map((user) => [user.email.split('@')[0], user]));
}

async function createSubmittedApplicants(store: JsonStore, users: Users): Promise<void> {
  const seen: { reference: string; hash: string }[] = [];

  for (const [index, [firstName, lastName]] of APPLICANTS.entries()) {
    // The last applicant re-uses the third image, so the "same photo" signal has something to show.
    const imageIndex = index === APPLICANTS.length - 1 ? 2 : index;
    const selfie = await prepareSelfie(await syntheticSelfie(imageIndex));
    const submittedAt = new Date(Date.now() - (APPLICANTS.length - index) * 47 * MINUTE);

    const closest = seen
      .map((other) => ({
        reference: other.reference,
        distance: hammingDistance(selfie.hash, other.hash),
      }))
      .sort((a, b) => a.distance - b.distance)[0];
    const risk = scoreRisk({
      duplicate: closest ?? null,
      faceCount: 1,
      faceScore: 0.95,
      faceCovered: false,
      brightness: selfie.brightness,
      sharpness: selfie.sharpness,
      secondsToSubmit: 35 + index,
      attempts: 1,
      recentFromSameIp: 0,
      ...BEHAVIOUR[index],
    });

    const isPending = index % 6 === 4 || index === 3;
    const isFinal = index === 0;
    const reviewer = index % 2 === 0 ? users.reviewer : users.reviewer2;

    store.transaction(({ db, saveSelfie }) => {
      const row = addSubmission(
        db,
        { firstName, lastName, email: `${firstName}.${lastName}@example.com`.toLowerCase() },
        {
          tokenHash: generateLinkToken().tokenHash,
          expiresAt: new Date(submittedAt.getTime() + config.linkTtlMinutes * MINUTE),
        },
        new Date(submittedAt.getTime() - MINUTE),
      );
      saveSelfie(row.id, selfie.jpeg);
      Object.assign(row, {
        status: 'SUBMITTED',
        linkOpenedAt: new Date(submittedAt.getTime() - 40 * 1000),
        submittedAt,
        selfieHash: selfie.hash,
        brightness: selfie.brightness,
        sharpness: selfie.sharpness,
        faceCount: 1,
        faceScore: 0.95,
        faceCovered: false,
        attempts: 1,
        riskScore: risk.score,
        riskLevel: risk.level,
        riskReasons: risk.reasons,
      } satisfies Partial<SubmissionRecord>);
      seen.push({ reference: formatReference(row.sequence), hash: selfie.hash });

      const staffOf = (user: UserRecord) => ({
        type: 'STAFF' as const,
        staff: { id: user.id, name: user.name, email: user.email, roles: user.roles },
      });
      recordAudit(
        db,
        row.id,
        staffOf(users.reviewer),
        AUDIT_ACTIONS.linkCreated,
        undefined,
        new Date(submittedAt.getTime() - MINUTE),
      );
      recordAudit(
        db,
        row.id,
        { type: 'CUSTOMER', name: firstName },
        AUDIT_ACTIONS.selfieSubmitted,
        `Risk ${risk.level} (${risk.score}): ${risk.reasons.map((reason) => reason.message).join('; ')}`,
        submittedAt,
      );

      if (!isPending && !isFinal) return;

      const comment =
        'Face is clear, well lit and matches the applicant details. Risk signals reviewed and none of them changes the outcome for this applicant.';
      const reviewedAt = new Date(submittedAt.getTime() + 20 * MINUTE);
      Object.assign(row, {
        status: 'PENDING_APPROVAL',
        reviewerId: reviewer.id,
        reviewDecision: 'APPROVE',
        reviewReasonTags: ['CLEAR_FACE', 'GOOD_QUALITY'],
        reviewComment: comment,
        acknowledgedRiskCodes: risk.reasons.map((reason) => reason.code),
        reviewedAt,
      } satisfies Partial<SubmissionRecord>);
      recordAudit(
        db,
        row.id,
        staffOf(reviewer),
        AUDIT_ACTIONS.decisionRecorded,
        `Approve: ${comment}`,
        reviewedAt,
      );

      if (!isFinal) return;

      const finalizedAt = new Date(submittedAt.getTime() + 30 * MINUTE);
      Object.assign(row, {
        status: 'FINAL_APPROVED',
        approverId: users.approver.id,
        finalizedAt,
      } satisfies Partial<SubmissionRecord>);
      recordAudit(
        db,
        row.id,
        staffOf(users.approver),
        AUDIT_ACTIONS.decisionConfirmed,
        undefined,
        finalizedAt,
      );
    });
  }
}

function createFreshLinks(store: JsonStore, users: Users): string[] {
  return FRESH_LINK_PEOPLE.map(([firstName, lastName]) => {
    const { token, tokenHash } = generateLinkToken();
    store.transaction(({ db }) => {
      const row = addSubmission(
        db,
        { firstName, lastName },
        { tokenHash, expiresAt: new Date(Date.now() + config.linkTtlMinutes * MINUTE) },
      );
      recordAudit(
        db,
        row.id,
        {
          type: 'STAFF',
          staff: {
            id: users.reviewer.id,
            name: users.reviewer.name,
            email: users.reviewer.email,
            roles: users.reviewer.roles,
          },
        },
        AUDIT_ACTIONS.linkCreated,
      );
    });
    return `${firstName} ${lastName}: ${config.publicAppUrl}/s/${token}`;
  });
}

/** Wipes the store and fills it with demo staff, applicants and a few unused customer links. */
export async function seedDatabase(store: JsonStore): Promise<string[]> {
  store.reset();
  const users = store.transaction(({ db }) => createUsers(db));
  await createSubmittedApplicants(store, users);
  return createFreshLinks(store, users);
}

export function printSeedSummary(links: string[]): void {
  console.log('\nDemo data is ready.\n\nStaff accounts:');
  for (const account of DEMO_ACCOUNTS) {
    console.log(
      `  ${account.roles.join(' + ').padEnd(19)} ${account.email.padEnd(28)} ${account.password}`,
    );
  }
  console.log(`\nCustomer links (valid ${config.linkTtlMinutes} minutes, single use):`);
  for (const link of links) console.log(`  ${link}`);
  console.log('\nMore links: sign in as staff and use "New link".\n');
}