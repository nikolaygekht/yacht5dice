// Controller: the high scores (D-048) and your record against each opponent (D-050) as the game
// plays — each in memory, read once when the page opens, so a match's end needs no wait on storage;
// each change saved behind it. A session's match is counted once, the first time its view is over:
// the person's Grand total in the match's high-score row, and against a bot their outcome by the
// standings with that total; Play again is a new match, counted again at its own end. The store's
// failures are swallowed: the game plays on, the books in memory only.
import type { MatchSession } from '../match/MatchSession';
import type { Setup } from '../menu/setup';
import { NO_SCORES, consider, rowOf, storedScores, type HighScores, type NewBest, type ScoreRow } from './highScores';
import type { ResultStore, ScoreStore } from './MatchStore';
import { NO_RESULTS, addResult, resultRowOf, storedResults, type MatchOutcome, type ResultRow, type Results } from './results';
import type { OpponentId } from '../match/lineUp';

export class ScoreBook {
  #scores: HighScores;
  readonly #store: ScoreStore;

  constructor(scores: HighScores, store: ScoreStore) {
    this.#scores = scores;
    this.#store = store;
  }

  get scores(): HighScores {
    return this.#scores;
  }

  /** A finished match's `total` in `row`: the new best it set, saved — or null, nothing changed. */
  record(row: ScoreRow, total: number): NewBest | null {
    const { scores, best } = consider(this.#scores, row, total);
    if (best) this.#save(scores);
    return best;
  }

  /** Every row emptied (after the question — the screen's). */
  clear(): void {
    this.#save(NO_SCORES);
  }

  #save(scores: HighScores): void {
    this.#scores = scores;
    this.#store.save(storedScores(scores)).catch(() => {});
  }
}

export class ResultBook {
  #results: Results;
  readonly #store: ResultStore;

  constructor(results: Results, store: ResultStore) {
    this.#results = results;
    this.#store = store;
  }

  get results(): Results {
    return this.#results;
  }

  /** Every opponent's record emptied (after the question — the screen's, D-051). */
  clear(): void {
    this.#results = NO_RESULTS;
    this.#store.save(storedResults(NO_RESULTS)).catch(() => {});
  }

  /** A finished match against `opponent` in `row`: counted, saved. */
  record(opponent: OpponentId, row: ResultRow, outcome: MatchOutcome, total: number): void {
    this.#results = addResult(this.#results, opponent, row, outcome, total);
    this.#store.save(storedResults(this.#results)).catch(() => {});
  }
}

/**
 * Counts the session's matches into `book` — and, against a bot, into `results`; returns the stop.
 * `onbest` hears each match's new best, or null, once both books are written.
 */
export function keepScores(session: MatchSession, setup: Setup, book: ScoreBook, onbest: (best: NewBest | null) => void = () => {}, results: ResultBook | null = null): () => void {
  const row = rowOf(setup);
  const against = resultRowOf(setup);
  let seed = session.seed;
  let counted = false;
  const tell = (): void => {
    if (session.seed !== seed) {
      seed = session.seed; // Play again: a new match
      counted = false;
      onbest(null);
    }
    if (counted || (row === null && against === null)) return;
    const view = session.view;
    if (!view.isOver) return;
    counted = true;
    const me = view.seats.findIndex((seat) => seat.who.kind === 'person');
    const total = view.seats[me]?.totals.grand;
    if (total === undefined) return onbest(null);
    if (against && results) {
      const outcome: MatchOutcome = view.outcome.kind === 'win' ? (view.outcome.seat === me ? 'won' : 'lost') : 'drawn';
      results.record(against.opponent, against.row, outcome, total);
    }
    onbest(row === null ? null : book.record(row, total));
  };
  tell();
  return session.subscribe(tell);
}
