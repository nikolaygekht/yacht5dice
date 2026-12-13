// Entity (rule): the high scores (GAME-DESIGN §7.4, D-048) — a person's best Grand total in six rows,
// Solo, Battle and Duplicate, each in Classic and in Color; face to face counts in none. A finished
// match's total replaces its row's best only if higher, and says what it replaced. What is read back
// from storage is checked whole, and anything else is refused.
import type { RulesName } from '../launch';
import type { Setup } from '../menu/setup';

export const ROWS = ['solo.classic', 'solo.color', 'battle.classic', 'battle.color', 'duplicate.classic', 'duplicate.color'] as const;
export type ScoreRow = (typeof ROWS)[number];

/** Each row's best; a row with no finished match yet has none. */
export type HighScores = Readonly<Partial<Record<ScoreRow, number>>>;

export const NO_SCORES: HighScores = {};

/** A new best: its row, and the best it replaced — null for the row's first. */
export interface NewBest {
  readonly row: ScoreRow;
  readonly previous: number | null;
}

/** As kept in storage. */
export interface StoredScores {
  readonly format: 1;
  readonly best: HighScores;
}

export function rowOf(setup: Setup): ScoreRow | null {
  const rules: RulesName = setup.rules;
  if (setup.mode !== 'freeGame') return `${setup.mode}.${rules}`;
  return setup.players === 'solo' ? `solo.${rules}` : null;
}

/** The table after a finished match's `total` in `row`, and the new best it set, if it set one. */
export function consider(scores: HighScores, row: ScoreRow, total: number): { readonly scores: HighScores; readonly best: NewBest | null } {
  const previous = scores[row] ?? null;
  if (previous !== null && total <= previous) return { scores, best: null };
  return { scores: { ...scores, [row]: total }, best: { row, previous } };
}

export function storedScores(scores: HighScores): StoredScores {
  return { format: 1, best: scores };
}

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isRow = (x: string): x is ScoreRow => (ROWS as readonly string[]).includes(x);

/** `data` as the high scores, or null if any part of it is not. */
export function parseHighScores(data: unknown): HighScores | null {
  if (!isRecord(data) || data.format !== 1 || !isRecord(data.best)) return null;
  const scores: Partial<Record<ScoreRow, number>> = {};
  for (const [row, score] of Object.entries(data.best)) {
    if (!isRow(row) || typeof score !== 'number' || !Number.isSafeInteger(score) || score < 0) return null;
    scores[row] = score;
  }
  return scores;
}
