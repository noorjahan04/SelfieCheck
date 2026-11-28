import { Router } from 'express';
import { z } from 'zod';
import { formatReference } from '@selfiecheck/shared';
import { config } from '../config';
import { store } from '../db';
import { generateLinkToken } from '../domain/linkToken';
import { currentStaff, requirePermission } from '../http/auth';
import { handle, parse } from '../http/handle';
import { AUDIT_ACTIONS, recordAudit } from '../services/audit';
import { addSubmission } from '../store/records';

const newLinkSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter a first name.').max(60),
  lastName: z.string().trim().min(1, 'Enter a last name.').max(60),
  email: z
    .string()
    .trim()
    .max(120)
    .email('Enter a valid email address.')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .transform((value) => value || undefined),
});

export const staffLinksRouter = Router();

staffLinksRouter.post(
  '/',
  requirePermission('link:create'),
  handle(async (req, res) => {
    const staff = currentStaff(req);
    const applicant = parse(newLinkSchema, req.body);
    const { token, tokenHash } = generateLinkToken();
    const expiresAt = new Date(Date.now() + config.linkTtlMinutes * 60 * 1000);

    const created = store.transaction(({ db }) => {
      const submission = addSubmission(db, applicant, { tokenHash, expiresAt });
      recordAudit(db, submission.id, { type: 'STAFF', staff }, AUDIT_ACTIONS.linkCreated);
      return { id: submission.id, sequence: submission.sequence };
    });

    res.status(201).json({
      id: created.id,
      reference: formatReference(created.sequence),
      url: `${config.publicAppUrl}/s/${token}`,
      expiresAt,
    });
  }),
);
