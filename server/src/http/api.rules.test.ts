import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import bcrypt from 'bcryptjs';
import type { Role } from '@selfiecheck/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { SubmissionRecord } from '../store/types';

/**
 * These tests call the real Express app over HTTP, exactly like someone bypassing the screens
 * would (rule R7). They use a throw-away data folder, so your demo data is never touched.
 *
 * The environment is set BEFORE the app is imported, because `config.ts` reads it on import.
 */
const dataDir = mkdtempSync(join(tmpdir(), 'selfiecheck-api-'));
process.env.JWT_SECRET = 'test-secret-only-for-api-tests';
process.env.DATA_DIR = dataDir;

async function loadServer() {
  const [{ createApp }, { store }, records, tokens] = await Promise.all([
    import('../app'),
    import('../db'),
    import('../store/records'),
    import('../domain/linkToken'),
  ]);
  return {
    createApp,
    store,
    addSubmission: records.addSubmission,
    findSubmission: records.findSubmission,
    generateLinkToken: tokens.generateLinkToken,
    hashToken: tokens.hashToken,
  };
}

type TestServer = Awaited<ReturnType<typeof loadServer>>;

const PASSWORD = 'Password123!';
const GOOD_COMMENT = 'The face is clear and the photo is fine.';
const LONG_COMMENT =
  'I checked the duplicate photo reason against the earlier submission and the two selfies are clearly different people, so I am comfortable with this decision.';

let ctx: TestServer;
let server: Server;
let baseUrl: string;

interface ApiResult {
  status: number;
  body: { error?: { code?: string; details?: { fieldErrors?: Record<string, string> } } } & Record<
    string,
    unknown
  >;
}

async function call(
  method: string,
  path: string,
  options: { cookie?: string; json?: unknown; form?: FormData } = {},
): Promise<ApiResult> {
  const headers: Record<string, string> = {};
  if (options.cookie) headers.cookie = options.cookie;
  if (options.json !== undefined) headers['content-type'] = 'application/json';

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: options.form ?? (options.json !== undefined ? JSON.stringify(options.json) : undefined),
  });
  const text = await response.text();
  return { status: response.status, body: text ? (JSON.parse(text) as ApiResult['body']) : {} };
}

async function signIn(email: string): Promise<string> {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  expect(response.status).toBe(200);
  const cookie = response.headers.get('set-cookie')?.split(';')[0];
  if (!cookie) throw new Error('The server did not set a session cookie.');
  return cookie;
}

function createStaff(email: string, roles: Role[]): void {
  ctx.store.transaction(({ db }) => {
    db.users.push({
      id: randomUUID(),
      email,
      name: email.split('@')[0] ?? email,
      passwordHash: bcrypt.hashSync(PASSWORD, 4),
      roles,
      createdAt: new Date(),
    });
  });
}

/** Puts a submission straight into the database in any state, so each test starts clean. */
function seedSubmission(overrides: Partial<SubmissionRecord> = {}): { id: string; token: string } {
  const { token, tokenHash } = ctx.generateLinkToken();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  const id = ctx.store.transaction(({ db }) => {
    const row = ctx.addSubmission(db, { firstName: 'Test', lastName: 'Person' }, { tokenHash, expiresAt });
    Object.assign(row, overrides);
    return row.id;
  });
  return { id, token };
}

function seedWaitingForReview(overrides: Partial<SubmissionRecord> = {}) {
  return seedSubmission({
    status: 'SUBMITTED',
    submittedAt: new Date(),
    riskScore: 5,
    riskLevel: 'LOW',
    riskReasons: [{ code: 'NO_SIGNALS', message: 'No risk signals found', points: 0 }],
    ...overrides,
  });
}

const statusOf = (id: string) => ctx.store.read((db) => ctx.findSubmission(db, id)?.status);

const reviewBody = (comment = GOOD_COMMENT) => ({
  decision: 'APPROVE',
  reasonTags: ['CLEAR_FACE'],
  comment,
  acknowledgedRiskCodes: [],
});

beforeAll(async () => {
  ctx = await loadServer();
  createStaff('reviewer@test.local', ['REVIEWER']);
  createStaff('approver@test.local', ['APPROVER']);
  createStaff('lead@test.local', ['REVIEWER', 'APPROVER']);

  server = await new Promise<Server>((resolve) => {
    const listening = ctx.createApp().listen(0, () => resolve(listening));
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  rmSync(dataDir, { recursive: true, force: true });
});

describe('customer link (R1)', () => {
  it('opens a valid link and shows only the first name', async () => {
    const { token } = seedSubmission();
    const { status, body } = await call('GET', `/api/links/${token}`);
    expect(status).toBe(200);
    expect(body.firstName).toBe('Test');
    expect(Object.keys(body).sort()).toEqual(['expiresAt', 'firstName']);
  });

  it('says an unknown link is not valid', async () => {
    const { status, body } = await call('GET', '/api/links/not-a-real-token');
    expect(status).toBe(404);
    expect(body.error?.code).toBe('LINK_UNKNOWN');
  });

  it('says an expired link has expired, and marks it as expired', async () => {
    const { id, token } = seedSubmission({ linkExpiresAt: new Date(Date.now() - 1000) });
    const { status, body } = await call('GET', `/api/links/${token}`);
    expect(status).toBe(410);
    expect(body.error?.code).toBe('LINK_EXPIRED');
    expect(statusOf(id)).toBe('LINK_EXPIRED');
  });

  it('says a used link was already used, and refuses a second selfie on it', async () => {
    const { token } = seedWaitingForReview();

    const opened = await call('GET', `/api/links/${token}`);
    expect(opened.status).toBe(410);
    expect(opened.body.error?.code).toBe('LINK_USED');

    const form = new FormData();
    form.append('selfie', new Blob(['not really a photo'], { type: 'image/jpeg' }), 'selfie.jpg');
    const upload = await call('POST', `/api/links/${token}/selfie`, { form });
    expect(upload.status).toBe(410);
    expect(upload.body.error?.code).toBe('LINK_USED');
  });

  it('stores only a hash of the link, never the link itself', async () => {
    const cookie = await signIn('reviewer@test.local');
    const created = await call('POST', '/api/staff/links', {
      cookie,
      json: { firstName: 'Asha', lastName: 'Rao' },
    });
    expect(created.status).toBe(201);

    const token = String(created.body.url).split('/s/')[1] ?? '';
    expect(token.length).toBeGreaterThanOrEqual(40);
    const row = ctx.store.read((db) =>
      db.submissions.find((candidate) => candidate.id === created.body.id),
    );
    expect(row?.linkTokenHash).toBe(ctx.hashToken(token));
    expect(row?.linkTokenHash).not.toBe(token);
  });
});

describe('who can do what, even when calling the API directly (R7)', () => {
  it('rejects people who are not signed in', async () => {
    const { id } = seedWaitingForReview();
    expect((await call('GET', '/api/submissions?queue=review')).status).toBe(401);
    expect((await call('GET', `/api/submissions/${id}`)).status).toBe(401);
    expect((await call('POST', `/api/submissions/${id}/review`, { json: reviewBody() })).status).toBe(
      401,
    );
  });

  it('keeps each queue for its own role', async () => {
    const reviewer = await signIn('reviewer@test.local');
    const approver = await signIn('approver@test.local');
    expect((await call('GET', '/api/submissions?queue=review', { cookie: reviewer })).status).toBe(200);
    expect((await call('GET', '/api/submissions?queue=approval', { cookie: reviewer })).status).toBe(403);
    expect((await call('GET', '/api/submissions?queue=approval', { cookie: approver })).status).toBe(200);
    expect((await call('GET', '/api/submissions?queue=review', { cookie: approver })).status).toBe(403);
  });

  it('stops an approver from recording the first decision', async () => {
    const { id } = seedWaitingForReview();
    const approver = await signIn('approver@test.local');
    const { status } = await call('POST', `/api/submissions/${id}/review`, {
      cookie: approver,
      json: reviewBody(),
    });
    expect(status).toBe(403);
    expect(statusOf(id)).toBe('SUBMITTED');
  });

  it('stops a reviewer from confirming or sending back', async () => {
    const { id } = seedWaitingForReview({ status: 'PENDING_APPROVAL' });
    const reviewer = await signIn('reviewer@test.local');
    const { status } = await call('POST', `/api/submissions/${id}/approval`, {
      cookie: reviewer,
      json: { action: 'CONFIRM', comment: '' },
    });
    expect(status).toBe(403);
    expect(statusOf(id)).toBe('PENDING_APPROVAL');
  });
});

describe('maker-checker (R2, R3, R4, R5)', () => {
  it('keeps a first decision non-final until a different person confirms (R2)', async () => {
    const { id } = seedWaitingForReview();
    const reviewer = await signIn('reviewer@test.local');
    const approver = await signIn('approver@test.local');

    const recorded = await call('POST', `/api/submissions/${id}/review`, {
      cookie: reviewer,
      json: reviewBody(),
    });
    expect(recorded.status).toBe(200);
    expect(statusOf(id)).toBe('PENDING_APPROVAL');

    const confirmed = await call('POST', `/api/submissions/${id}/approval`, {
      cookie: approver,
      json: { action: 'CONFIRM', comment: '' },
    });
    expect(confirmed.status).toBe(200);
    expect(statusOf(id)).toBe('FINAL_APPROVED');
  });

  it('does not let the person who made the first decision confirm it (R3)', async () => {
    const { id } = seedWaitingForReview();
    const lead = await signIn('lead@test.local');

    const recorded = await call('POST', `/api/submissions/${id}/review`, {
      cookie: lead,
      json: reviewBody(),
    });
    expect(recorded.status).toBe(200);

    const ownConfirm = await call('POST', `/api/submissions/${id}/approval`, {
      cookie: lead,
      json: { action: 'CONFIRM', comment: '' },
    });
    expect(ownConfirm.status).toBe(403);
    expect(ownConfirm.body.error?.code).toBe('SAME_PERSON');
    expect(statusOf(id)).toBe('PENDING_APPROVAL');
  });

  it('needs a comment to send back, and shows it to the reviewer (R4)', async () => {
    const { id } = seedWaitingForReview({ status: 'PENDING_APPROVAL' });
    const approver = await signIn('approver@test.local');

    const withoutComment = await call('POST', `/api/submissions/${id}/approval`, {
      cookie: approver,
      json: { action: 'SEND_BACK', comment: '' },
    });
    expect(withoutComment.status).toBe(400);
    expect(statusOf(id)).toBe('PENDING_APPROVAL');

    const withComment = await call('POST', `/api/submissions/${id}/approval`, {
      cookie: approver,
      json: { action: 'SEND_BACK', comment: 'Please look at the lighting again.' },
    });
    expect(withComment.status).toBe(200);
    expect(statusOf(id)).toBe('SUBMITTED');
    expect(
      ctx.store.read((db) => ctx.findSubmission(db, id)?.sendBackComment),
    ).toBe('Please look at the lighting again.');
  });

  it('cannot change a final decision (R5)', async () => {
    const { id } = seedWaitingForReview({
      status: 'FINAL_REJECTED',
      reviewDecision: 'REJECT',
      reviewerId: randomUUID(),
    });
    const approver = await signIn('approver@test.local');
    const reviewer = await signIn('reviewer@test.local');

    const confirmAgain = await call('POST', `/api/submissions/${id}/approval`, {
      cookie: approver,
      json: { action: 'CONFIRM', comment: '' },
    });
    const reviewAgain = await call('POST', `/api/submissions/${id}/review`, {
      cookie: reviewer,
      json: reviewBody(),
    });
    expect(confirmAgain.status).toBe(409);
    expect(reviewAgain.status).toBe(409);
    expect(statusOf(id)).toBe('FINAL_REJECTED');
  });
});

describe('riskier means more justification, enforced by the server (R6)', () => {
  it('refuses a very short comment on a low-risk submission', async () => {
    const { id } = seedWaitingForReview();
    const reviewer = await signIn('reviewer@test.local');
    const { status, body } = await call('POST', `/api/submissions/${id}/review`, {
      cookie: reviewer,
      json: reviewBody('ok'),
    });
    expect(status).toBe(400);
    expect(body.error?.details?.fieldErrors?.comment).toBeDefined();
  });

  it('needs a long comment and every risk reason acknowledged on a high-risk submission', async () => {
    const { id } = seedWaitingForReview({
      riskScore: 80,
      riskLevel: 'HIGH',
      riskReasons: [{ code: 'DUPLICATE_SELFIE', message: 'Same photo as SC-0001', points: 60 }],
    });
    const reviewer = await signIn('reviewer@test.local');

    const mediumComment = await call('POST', `/api/submissions/${id}/review`, {
      cookie: reviewer,
      json: reviewBody('This comment is long enough for a low risk but not for a high one.'),
    });
    expect(mediumComment.status).toBe(400);

    const notAcknowledged = await call('POST', `/api/submissions/${id}/review`, {
      cookie: reviewer,
      json: reviewBody(LONG_COMMENT),
    });
    expect(notAcknowledged.status).toBe(400);
    expect(notAcknowledged.body.error?.details?.fieldErrors?.acknowledgedRiskCodes).toBeDefined();
    expect(statusOf(id)).toBe('SUBMITTED');

    const complete = await call('POST', `/api/submissions/${id}/review`, {
      cookie: reviewer,
      json: { ...reviewBody(LONG_COMMENT), acknowledgedRiskCodes: ['DUPLICATE_SELFIE'] },
    });
    expect(complete.status).toBe(200);
    expect(statusOf(id)).toBe('PENDING_APPROVAL');
  });

  it('asks the approver for a comment to confirm a high-risk submission', async () => {
    const { id } = seedWaitingForReview({
      status: 'PENDING_APPROVAL',
      riskScore: 80,
      riskLevel: 'HIGH',
      reviewerId: randomUUID(),
      reviewDecision: 'APPROVE',
    });
    const approver = await signIn('approver@test.local');

    const noComment = await call('POST', `/api/submissions/${id}/approval`, {
      cookie: approver,
      json: { action: 'CONFIRM', comment: '' },
    });
    expect(noComment.status).toBe(400);

    const withComment = await call('POST', `/api/submissions/${id}/approval`, {
      cookie: approver,
      json: { action: 'CONFIRM', comment: 'Checked the reviewer notes, agree with them.' },
    });
    expect(withComment.status).toBe(200);
    expect(statusOf(id)).toBe('FINAL_APPROVED');
  });
});
