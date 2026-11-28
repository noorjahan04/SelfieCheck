import { parseReference } from '@selfiecheck/shared';

interface Searchable {
  sequence: number;
  firstName: string;
  lastName: string;
}

/**
 * True when the text is the reference ("SC-0012" or "12"), or when every word of it
 * appears in the first or last name. Upper or lower case does not matter.
 */
export function matchesSearch(row: Searchable, search: string | undefined): boolean {
  const text = search?.trim();
  if (!text) return true;
  if (parseReference(text) === row.sequence) return true;
  const first = row.firstName.toLowerCase();
  const last = row.lastName.toLowerCase();
  return text
    .toLowerCase()
    .split(/\s+/)
    .every((word) => first.includes(word) || last.includes(word));
}
