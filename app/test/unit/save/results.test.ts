// Your record against each opponent (GAME-DESIGN §7.5, D-050): a finished match against a bot adds a
// win, a loss or a draw to that opponent's row, and its total to the best if higher; data read back
// from storage checked whole (layer 1).
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETUP, type Setup } from '../../../src/menu/setup';
import { NO_RESULTS, addResult, parseResults, resultRowOf, storedResults, type Results } from '../../../src/save/results';

const setup = (patch: Partial<Setup>): Setup => ({ ...DEFAULT_SETUP, ...patch });

describe('resultRowOf — the opponent and row a match counts in', () => {
  it.each<[Partial<Setup>, string, string]>([
    [{ mode: 'battle', rules: 'classic', opponent: 'margo' }, 'margo', 'battle.classic'],
    [{ mode: 'battle', rules: 'color', opponent: 'tema' }, 'tema', 'battle.color'],
    [{ mode: 'duplicate', rules: 'classic', opponent: 'magistr' }, 'magistr', 'duplicate.classic'],
    [{ mode: 'duplicate', rules: 'color', opponent: 'iris' }, 'iris', 'duplicate.color'],
  ])('%o → %s, %s', (patch, opponent, row) => {
    expect(resultRowOf(setup(patch))).toEqual({ opponent, row });
  });

  it.each(['solo', 'faceToFace'] as const)('Free game (%s) counts against no one', (players) => {
    expect(resultRowOf(setup({ mode: 'freeGame', players }))).toBeNull();
  });
});

describe('addResult — a finished match into the record', () => {
  it('the first: its outcome counted, its total the best', () => {
    expect(addResult(NO_RESULTS, 'margo', 'battle.classic', 'won', 254)).toEqual({ margo: { 'battle.classic': { won: 1, lost: 0, drawn: 0, best: 254 } } });
  });

  it('a loss and a draw add to their own counts; the best only if higher; other rows untouched', () => {
    let r: Results = addResult(NO_RESULTS, 'lekha', 'duplicate.color', 'won', 300);
    r = addResult(r, 'lekha', 'duplicate.color', 'lost', 280);
    r = addResult(r, 'lekha', 'duplicate.color', 'drawn', 310);
    r = addResult(r, 'lekha', 'battle.color', 'lost', 120);
    expect(r).toEqual({ lekha: { 'duplicate.color': { won: 1, lost: 1, drawn: 1, best: 310 }, 'battle.color': { won: 0, lost: 1, drawn: 0, best: 120 } } });
  });

  it('leaves the record it was given as it was', () => {
    const r: Results = { tema: { 'battle.classic': { won: 2, lost: 0, drawn: 0, best: 200 } } };
    addResult(r, 'tema', 'battle.classic', 'lost', 250);
    expect(r).toEqual({ tema: { 'battle.classic': { won: 2, lost: 0, drawn: 0, best: 200 } } });
  });
});

describe('parseResults — the record read back from storage, checked whole', () => {
  const good: Results = { margo: { 'battle.classic': { won: 3, lost: 1, drawn: 0, best: 254 } }, magistr: { 'duplicate.color': { won: 0, lost: 2, drawn: 1, best: 0 } } };
  const stored = (byOpponent: unknown, format: unknown = 1): unknown => JSON.parse(JSON.stringify({ format, byOpponent })) as unknown;
  const cell = (patch: Record<string, unknown>) => stored({ margo: { 'battle.classic': { won: 1, lost: 0, drawn: 0, best: 10, ...patch } } });

  it('a record comes back as it was; an empty one is a record', () => {
    expect(parseResults(JSON.parse(JSON.stringify(storedResults(good))))).toEqual(good);
    expect(parseResults(stored({}))).toEqual(NO_RESULTS);
  });

  it.each<[string, unknown]>([
    ['nothing', null],
    ['another format', stored({}, 2)],
    ['no opponents', { format: 1 }],
    ['an opponent not in the roster', stored({ zorro: {} })],
    ['a row that is none of the four', stored({ margo: { 'solo.classic': { won: 1, lost: 0, drawn: 0, best: 1 } } })],
    ['a row that is not an object', stored({ margo: { 'battle.classic': 3 } })],
    ['a count as text', cell({ won: '1' })],
    ['a negative count', cell({ lost: -1 })],
    ['a fractional best', cell({ best: 2.5 })],
    ['a count missing', cell({ drawn: undefined })],
  ])('%s is refused', (_, data) => {
    expect(parseResults(data)).toBeNull();
  });
});
