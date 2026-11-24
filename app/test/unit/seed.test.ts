import { describe, expect, it } from 'vitest';
import { cryptoSeed } from '../../src/seed';

describe('cryptoSeed', () => {
  it('gives an integer in the seed range, 0 to 2^32 - 1 (Match)', () => {
    for (let i = 0; i < 100; i += 1) {
      const seed = cryptoSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThanOrEqual(0xffff_ffff);
    }
  });
});
