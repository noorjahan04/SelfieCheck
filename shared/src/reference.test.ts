import { describe, expect, it } from 'vitest';
import { formatReference, parseReference } from './reference';

describe('formatReference', () => {
  it('pads the number to four digits', () => {
    expect(formatReference(7)).toBe('SC-0007');
    expect(formatReference(12345)).toBe('SC-12345');
  });
});

describe('parseReference', () => {
  it('reads a reference in any common form', () => {
    expect(parseReference('SC-0921')).toBe(921);
    expect(parseReference('sc0921')).toBe(921);
    expect(parseReference(' 921 ')).toBe(921);
  });

  it('returns null for names', () => {
    expect(parseReference('Maria')).toBeNull();
  });
});
