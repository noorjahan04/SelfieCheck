import { describe, expect, it } from 'vitest';
import { formatWaiting, greetingFor } from './format';

const NOW = new Date('2026-11-28T12:00:00Z').getTime();
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60000).toISOString();

describe('formatWaiting', () => {
  it('says "less than a minute" for something brand new', () => {
    expect(formatWaiting(minutesAgo(0), NOW)).toBe('less than a minute');
  });

  it('uses minutes under an hour', () => {
    expect(formatWaiting(minutesAgo(45), NOW)).toBe('45 min');
  });

  it('uses hours and minutes under a day', () => {
    expect(formatWaiting(minutesAgo(200), NOW)).toBe('3 h 20 min');
    expect(formatWaiting(minutesAgo(120), NOW)).toBe('2 h');
  });

  it('uses days after that', () => {
    expect(formatWaiting(minutesAgo(24 * 60), NOW)).toBe('1 day');
    expect(formatWaiting(minutesAgo(3 * 24 * 60 + 50), NOW)).toBe('3 days');
  });

  it('never goes negative if the clock is slightly off', () => {
    expect(formatWaiting(minutesAgo(-5), NOW)).toBe('less than a minute');
  });
});

describe('greetingFor', () => {
  it('follows the time of day', () => {
    expect(greetingFor(8)).toBe('Good morning');
    expect(greetingFor(14)).toBe('Good afternoon');
    expect(greetingFor(21)).toBe('Good evening');
  });
});
