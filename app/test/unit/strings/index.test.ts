import { describe, expect, it } from 'vitest';
import { t } from '../../../src/strings';

describe('t', () => {
  it('gives the game its name (D-004)', () => {
    expect(t('app.title')).toBe('Yacht Dice Game');
  });
});
