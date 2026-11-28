import { describe, expect, it } from 'vitest';
import { differenceHash, hammingDistance } from './imageHash';

const gradient = (reverse: boolean) =>
  Uint8Array.from({ length: 72 }, (_, i) => {
    const x = i % 9;
    return reverse ? 255 - x * 20 : x * 20;
  });

describe('differenceHash', () => {
  it('produces a 16 character hex hash from a 9x8 grey image', () => {
    expect(differenceHash(gradient(false))).toMatch(/^[0-9a-f]{16}$/);
  });

  it('gives the same hash for the same image', () => {
    expect(differenceHash(gradient(false))).toBe(differenceHash(gradient(false)));
  });

  it('gives opposite hashes for mirrored brightness', () => {
    expect(differenceHash(gradient(false))).toBe('0000000000000000');
    expect(differenceHash(gradient(true))).toBe('ffffffffffffffff');
  });
});

describe('hammingDistance', () => {
  it('counts differing bits', () => {
    expect(hammingDistance('0000000000000000', '0000000000000000')).toBe(0);
    expect(hammingDistance('0000000000000000', '000000000000000f')).toBe(4);
    expect(hammingDistance('0000000000000000', 'ffffffffffffffff')).toBe(64);
  });
});
