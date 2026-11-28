import { describe, expect, it } from 'vitest';
import { matchesSearch } from './search';

const maria = { sequence: 12, firstName: 'Maria', lastName: 'Lopez' };

describe('matchesSearch', () => {
  it('matches everything when there is nothing to search for', () => {
    expect(matchesSearch(maria, undefined)).toBe(true);
    expect(matchesSearch(maria, '   ')).toBe(true);
  });

  it('finds a person by part of the first or last name, in any case', () => {
    expect(matchesSearch(maria, 'mar')).toBe(true);
    expect(matchesSearch(maria, 'LOPEZ')).toBe(true);
    expect(matchesSearch(maria, 'nobody')).toBe(false);
  });

  it('needs every word to match', () => {
    expect(matchesSearch(maria, 'maria lopez')).toBe(true);
    expect(matchesSearch(maria, 'maria brown')).toBe(false);
  });

  it('finds a person by reference number, with or without the SC- prefix', () => {
    expect(matchesSearch(maria, 'SC-0012')).toBe(true);
    expect(matchesSearch(maria, 'sc12')).toBe(true);
    expect(matchesSearch(maria, '12')).toBe(true);
    expect(matchesSearch(maria, 'SC-0013')).toBe(false);
  });
});
