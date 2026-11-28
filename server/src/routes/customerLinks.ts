import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { evaluateQuality, formatReference } from '@selfiecheck/shared';
import { config } from '../config';
import { store } from '../db';
import { hammingDistance } from '../domain/imageHash';
import { getLinkState, hashToken } from '../domain/linkToken';
import { scoreRisk } from '../domain/risk';
import { AppError } from '../errors';
import { handle, parse } from '../http/handle';
import { AUDIT_ACTIONS, recordAudit } from '../services/audit';
import { prepareSelfie } from '../services/selfie';
import { findSubmission } from '../store/records';
import type { SubmissionRecord } from '../store/types';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const SAME_NETWORK_WINDOW_MS = 60 * 60 * 1000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadBytes, files: 1 },
  fileFilter: (_req, file, accept) => accept(null, ACCEPTED_TYPES.includes(file.mimetype)),
});

const selfieFieldsSchema = z.object({
  faceCount: z
    .union([z.literal(''), z.coerce.number().int().min(0).max(20)])
    .optional()
    .transform((value) => (typeof value === 'number' ? value : null)),
  faceScore: z
    .union([z.literal(''), z.coerce.number().min(0).max(1)])
    .optional()
    .transform((value) => (typeof value === 'number' ? value : null)),
  faceCovered: z
    .enum(['', 'true', 'false'])
    .optional()
    .transform((value) => (value === 'true' ? true : value === 'false' ? false : null)),
  attempts: z.coerce.number().int().min(1).max(100).default(1),
});

const linkUsed = () => new AppError(410, 'LINK_USED', 'This link has already been used.');
const linkExpired = () => new AppError(410, 'LINK_EXPIRED', 'This link has expired.');

function expireLink(submissionId: string): void {
  store.transaction(({ db }) => {
    const row = findSubmission(db, submissionId);
    if (row?.status !== 'LINK_SENT') return;
    row.status = 'LINK_EXPIRED';
    recordAudit(db, row.id, { type: 'SYSTEM', name: 'System' }, AUDIT_ACTIONS.linkExpired);
  });
}

function findUsableLink(token: string): SubmissionRecord {
  const tokenHash = hashToken(token);
  const submission = store.read((db) =>
    db.submissions.find((candidate) => candidate.linkTokenHash === tokenHash),
  );
  if (!submission) throw new AppError(404, 'LINK_UNKNOWN', 'This link is not valid.');

  const state = getLinkState(submission, new Date());
  if (state === 'EXPIRED') {
    expireLink(submission.id);
    throw linkExpired();
  }
  if (state === 'USED') throw linkUsed();
  return submission;
}

function closestEarlierSelfie(submissionId: string, hash: string) {
  return store.read((db) =>
    db.submissions.reduce<{ reference: string; distance: number } | null>((closest, other) => {
      if (other.id === submissionId || !other.selfieHash) return closest;
      const distance = hammingDistance(hash, other.selfieHash);
      return !closest || distance < closest.distance
        ? { reference: formatReference(other.sequence), distance }
        : closest;
    }, null),
  );
}

function countRecentFromNetwork(submissionId: string, clientIp: string | null, now: Date): number {
  if (!clientIp) return 0;
  const since = now.getTime() - SAME_NETWORK_WINDOW_MS;
  return store.read(
    (db) =>
      db.submissions.filter(
        (other) =>
          other.id !== submissionId &&
          other.clientIp === clientIp &&
          other.submittedAt !== null &&
          other.submittedAt.getTime() >= since,
      ).length,
  );
}

export const customerLinksRouter = Router();

customerLinksRouter.get(
  '/:token',
  handle(async (req, res) => {
    const submission = findUsableLink(req.params.token);
    if (!submission.linkOpenedAt) {
      store.transaction(({ db }) => {
        const row = findSubmission(db, submission.id);
        if (row && !row.linkOpenedAt) row.linkOpenedAt = new Date();
      });
    }
    res.json({ firstName: submission.firstName, expiresAt: submission.linkExpiresAt });
  }),
);

customerLinksRouter.post(
  '/:token/selfie',
  upload.single('selfie'),
  handle(async (req, res) => {
    const submission = findUsableLink(req.params.token);
    if (!req.file) {
      throw new AppError(400, 'PHOTO_MISSING', 'We did not receive a photo. Please take it again.');
    }
    const { faceCount, faceScore, faceCovered, attempts } = parse(selfieFieldsSchema, req.body);
    const selfie = await prepareSelfie(req.file.buffer);

    // The same checks the phone runs, repeated here so a bypassed screen cannot slip a bad photo
    // (no face, two people, covered face) through. See README "Fraud checks" for the limits.
    const issues = evaluateQuality({ ...selfie, faceCount, faceCovered });
    if (issues.length > 0) {
      throw new AppError(422, 'PHOTO_QUALITY', 'The photo is not clear enough.', { issues });
    }

    const now = new Date();
    const clientIp = req.ip ?? null;
    const duplicate = closestEarlierSelfie(submission.id, selfie.hash);
    const risk = scoreRisk({
      duplicate,
      faceCount,
      faceScore,
      faceCovered,
      brightness: selfie.brightness,
      sharpness: selfie.sharpness,
      attempts,
      recentFromSameIp: countRecentFromNetwork(submission.id, clientIp, now),
      secondsToSubmit: submission.linkOpenedAt
        ? Math.round((now.getTime() - submission.linkOpenedAt.getTime()) / 1000)
        : null,
    });

    store.transaction(({ db, saveSelfie }) => {
      const row = findSubmission(db, submission.id);
      // Checked again inside the transaction: of two simultaneous uploads, only one can win (R1).
      if (!row || row.status !== 'LINK_SENT' || row.linkExpiresAt.getTime() <= now.getTime()) {
        throw linkUsed();
      }
      saveSelfie(row.id, selfie.jpeg);
      Object.assign(row, {
        status: 'SUBMITTED',
        submittedAt: now,
        selfieHash: selfie.hash,
        brightness: selfie.brightness,
        sharpness: selfie.sharpness,
        faceCount,
        faceScore,
        faceCovered,
        attempts,
        clientIp,
        riskScore: risk.score,
        riskLevel: risk.level,
        riskReasons: risk.reasons,
      } satisfies Partial<SubmissionRecord>);
      recordAudit(
        db,
        row.id,
        { type: 'CUSTOMER', name: row.firstName },
        AUDIT_ACTIONS.selfieSubmitted,
        `Risk ${risk.level} (${risk.score}): ${risk.reasons.map((reason) => reason.message).join('; ')}`,
      );
    });

    res.status(201).json({ reference: formatReference(submission.sequence) });
  }),
);
