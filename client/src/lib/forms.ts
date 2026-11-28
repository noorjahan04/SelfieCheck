import type { FieldErrors, FieldValues, ResolverResult } from 'react-hook-form';

export function toResolverResult<T extends FieldValues>(
  values: T,
  fieldErrors: Partial<Record<string, string>>,
): ResolverResult<T> {
  const entries = Object.entries(fieldErrors).filter(([, message]) => Boolean(message));
  if (entries.length === 0) return { values, errors: {} };
  return {
    values: {},
    errors: Object.fromEntries(
      entries.map(([field, message]) => [field, { type: 'validate', message }]),
    ) as FieldErrors<T>,
  };
}
