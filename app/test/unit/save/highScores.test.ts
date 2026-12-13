// The high scores (GAME-DESIGN §7.4, D-048): six rows, a match's row by its mode and rules, none face
// to face; a total that beats the row's best replaces it, with the previous told; data read back from
// storage checked whole (layer 1).
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETUP, type Setup } from '../../../src/menu/setup';
import { NO_SCORES, ROWS, consider, parseHighScores, rowOf, storedScores, type HighScores } from '../../../src/save/highScores';

const setup = (patch: Partial<Setup>): Setup => ({ ...DEFAULT_SETUP, ...patch });

describe('rowOf — the row a match counts in', () => {
  it.each<[Partial<Setup>, string]>([
    [{ mode: 'freeGame', players: 'solo', rules: 'classic' }, 'solo.classic'],
    [{ mode: 'freeGame', players: 'solo', rules: 'color' }, 'solo.color'],
    [{ mode: 'battle', rules: 'classic' }, 'battle.classic'],
    [{ mode: 'battle', rules: 'color' }, 'battle.color'],
    [{ mode: 'duplicate', rules: 'classic' }, 'duplicate.classic'],
    [{ mode: 'duplicate', rules: 'color', opponent: 'magistr' }, 'duplicate.color'],
  ])('%o → %s', (patch, row) => {
    expect(rowOf(setup(patch))).toBe(row);
  });

  it('face to face counts in none', () => {
    expect(rowOf(setup({ mode: 'freeGame', players: 'faceToFace', rules: 'classic' }))).toBeNull();
  });

  it('a Battle counts as a Battle whatever its Free game players were left at', () => {
    expect(rowOf(setup({ mode: 'battle', players: 'faceToFace' }))).toBe('battle.classic');
  });

  it('six rows, in the screen’s order', () => {
    expect(ROWS).toEqual(['solo.classic', 'solo.color', 'battle.classic', 'battle.color', 'duplicate.classic', 'duplicate.color']);
  });
});

describe('consider — a finished match’s total against its row', () => {
  it('the first in a row is a new best, with no previous', () => {
    expect(consider(NO_SCORES, 'solo.classic', 231)).toEqual({ scores: { 'solo.classic': 231 }, best: { row: 'solo.classic', previous: null } });
  });

  it('higher replaces the best and tells the previous; other rows untouched', () => {
    const scores: HighScores = { 'solo.classic': 231, 'battle.color': 301 };
    expect(consider(scores, 'battle.color', 314)).toEqual({ scores: { 'solo.classic': 231, 'battle.color': 314 }, best: { row: 'battle.color', previous: 301 } });
  });

  it.each([231, 230, 0])('%i against a best of 231 changes nothing', (total) => {
    const scores: HighScores = { 'solo.classic': 231 };
    const result = consider(scores, 'solo.classic', total);
    expect(result.best).toBeNull();
    expect(result.scores).toBe(scores);
  });

  it('a first score of 0 is still the row’s first', () => {
    expect(consider(NO_SCORES, 'duplicate.color', 0).best).toEqual({ row: 'duplicate.color', previous: null });
  });
});

describe('parseHighScores — the table read back from storage, checked whole', () => {
  const good: HighScores = { 'solo.classic': 271, 'duplicate.color': 0 };
  const stored = (best: unknown, format: unknown = 1): unknown => JSON.parse(JSON.stringify({ format, best })) as unknown;

  it('a table comes back as it was', () => {
    expect(parseHighScores(JSON.parse(JSON.stringify(storedScores(good))))).toEqual(good);
  });

  it('an empty table is a table', () => {
    expect(parseHighScores(stored({}))).toEqual(NO_SCORES);
  });

  it.each<[string, unknown]>([
    ['nothing', null],
    ['an array', []],
    ['another format', stored({}, 2)],
    ['no rows', { format: 1 }],
    ['rows as an array', stored([271])],
    ['a row that is none of the six', stored({ 'faceToFace.classic': 200 })],
    ['a score as text', stored({ 'solo.classic': '271' })],
    ['a negative score', stored({ 'solo.classic': -1 })],
    ['a fraction', stored({ 'solo.classic': 27.5 })],
    ['beyond a safe integer', stored({ 'solo.classic': 2 ** 53 })],
  ])('%s is refused', (_, data) => {
    expect(parseHighScores(data)).toBeNull();
  });
});
