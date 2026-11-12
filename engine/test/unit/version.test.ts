import { describe, expect, it } from 'vitest';
import { version } from '../../src/version';

describe('version', () => {
  it('is the engine version fixed for the skeleton', () => {
    expect(version()).toBe('0.1.0');
  });
});
