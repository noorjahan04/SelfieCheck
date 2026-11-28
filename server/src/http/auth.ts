import type { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { hasPermission, type Permission, type Role } from '@selfiecheck/shared';
import { config } from '../config';
import { store } from '../db';
import { AppError, forbidden } from '../errors';

export const SESSION_COOKIE = 'sc_session';

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  roles: Role[];
}

declare module 'express-serve-static-core' {
  interface Request {
    staff?: StaffUser;
  }
}

export function signSession(userId: string): string {
  return jwt.sign({}, config.jwtSecret, { subject: userId, expiresIn: `${config.sessionHours}h` });
}

function readUserId(req: Request): string | null {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  if (typeof token !== 'string') return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    return typeof payload === 'object' && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

function loadStaff(req: Request): void {
  const userId = readUserId(req);
  const user = userId
    ? store.read((db) => db.users.find((candidate) => candidate.id === userId))
    : undefined;
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.');
  req.staff = { id: user.id, name: user.name, email: user.email, roles: user.roles };
}

export const authenticate: RequestHandler = (req, _res, next) => {
  try {
    loadStaff(req);
    next();
  } catch (error) {
    next(error);
  }
};

export function currentStaff(req: Request): StaffUser {
  if (!req.staff) throw new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.');
  return req.staff;
}

export function requirePermission(permission: Permission): RequestHandler[] {
  return [
    authenticate,
    (req, _res, next) =>
      hasPermission(currentStaff(req).roles, permission) ? next() : next(forbidden()),
  ];
}
