import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config';
import { store } from '../db';
import { AppError } from '../errors';
import { SESSION_COOKIE, authenticate, currentStaff, signSession } from '../http/auth';
import { handle, parse } from '../http/handle';

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.').max(200),
});

const UNKNOWN_USER_HASH = bcrypt.hashSync('timing-safe-placeholder', 10);

export const authRouter = Router();

authRouter.post(
  '/login',
  handle(async (req, res) => {
    const { email, password } = parse(loginSchema, req.body);
    const user = store.read((db) => db.users.find((candidate) => candidate.email === email));
    const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
    if (!user || !passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is not correct.');
    }

    res.cookie(SESSION_COOKIE, signSession(user.id), {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.isProduction,
      maxAge: config.sessionHours * 60 * 60 * 1000,
    });
    res.json({ user: { id: user.id, name: user.name, email: user.email, roles: user.roles } });
  }),
);

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.status(204).end();
});

authRouter.get('/me', authenticate, (req, res) => {
  res.json({ user: currentStaff(req) });
});
