import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodTypeAny, z } from 'zod';
import { AppError } from '../errors';

export function handle(fn: (req: Request, res: Response) => Promise<void>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
}

export function parse<Schema extends ZodTypeAny>(schema: Schema, data: unknown): z.output<Schema> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError(400, 'VALIDATION', 'Some details are missing or not valid.', {
      fieldErrors: Object.fromEntries(
        Object.entries(
          result.error.flatten().fieldErrors as Record<string, string[] | undefined>,
        ).map(([field, messages]) => [field, messages?.[0] ?? 'Not valid.']),
      ),
    });
  }
  return result.data;
}

export function rejectFieldErrors(fieldErrors: Record<string, string | undefined>): void {
  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(400, 'VALIDATION', 'Please fix the highlighted fields.', { fieldErrors });
  }
}
