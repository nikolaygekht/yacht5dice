// Entity (rule): your record against each opponent (GAME-DESIGN §7.5, D-050) — per opponent, Battle
// and Duplicate each in Classic and in Color: the matches won, lost and drawn, and your best Grand
// total against them. Every finished match against a bot adds to it; Free game adds to none. What is
// read back from storage is checked whole, and anything else is refused.
import { isOpponent, type OpponentId } from '../match/lineUp';
import type { Setup } from '../menu/setup';

export const RESULT_ROWS = ['battle.classic', 'battle.color', 'duplicate.classic', 'duplicate.color'] as const;
export type ResultRow = (typeof RESULT_ROWS)[number];

export interface Tally {
  readonly won: number;
  readonly lost: number;
  readonly drawn: number;
  readonly best: number;
}

/** Each opponent's rows with a finished match; one with none has no entry. */
export type Results = Readonly<Partial<Record<OpponentId, Readonly<Partial<Record<ResultRow, Tally>>>>>>;

export const NO_RESULTS: Results = {};

export type MatchOutcome = 'won' | 'lost' | 'drawn';

/** As kept in storage. */
export interface StoredResults {
  readonly format: 1;
  readonly byOpponent: Results;
}

/** The opponent and row a match counts in; none in Free game. */
export function resultRowOf(setup: Setup): { readonly opponent: OpponentId; readonly row: ResultRow } | null {
  return setup.mode === 'freeGame' ? null : { opponent: setup.opponent, row: `${setup.mode}.${setup.rules}` };
}

/** The record after a finished match: its outcome counted, its total the best if higher. */
export function addResult(results: Results, opponent: OpponentId, row: ResultRow, outcome: MatchOutcome, total: number): Results {
  const rows = results[opponent] ?? {};
  const was = rows[row] ?? { won: 0, lost: 0, drawn: 0, best: total };
  const now: Tally = { ...was, [outcome]: was[outcome] + 1, best: Math.max(was.best, total) };
  return { ...results, [opponent]: { ...rows, [row]: now } };
}

export function storedResults(results: Results): StoredResults {
  return { format: 1, byOpponent: results };
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isRow = (x: string): x is ResultRow => (RESULT_ROWS as readonly string[]).includes(x);
const count = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;

/** `data` as the record, or null if any part of it is not. */
export function parseResults(data: unknown): Results | null {
  if (!isObject(data) || data.format !== 1 || !isObject(data.byOpponent)) return null;
  const results: Partial<Record<OpponentId, Partial<Record<ResultRow, Tally>>>> = {};
  for (const [opponent, rows] of Object.entries(data.byOpponent)) {
    if (!isOpponent(opponent) || !isObject(rows)) return null;
    const parsed: Partial<Record<ResultRow, Tally>> = {};
    for (const [row, r] of Object.entries(rows)) {
      if (!isRow(row) || !isObject(r) || !count(r.won) || !count(r.lost) || !count(r.drawn) || !count(r.best)) return null;
      parsed[row] = { won: r.won, lost: r.lost, drawn: r.drawn, best: r.best };
    }
    results[opponent] = parsed;
  }
  return results;
}
