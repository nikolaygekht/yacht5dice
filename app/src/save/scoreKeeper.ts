// Controller: the high scores as the game plays (D-048) — the table in memory, read once when the page
// opens, so a match's end needs no wait on storage; each new best saved behind it. A session's match
// is counted once, the first time its view is over: the person's Grand total in the match's row; Play
// again is a new match, counted again at its own end. The store's failures are swallowed: the game
// plays on, the table in memory only.
import type { MatchSession } from '../match/MatchSession';
import type { Setup } from '../menu/setup';
import { NO_SCORES, consider, rowOf, storedScores, type HighScores, type NewBest, type ScoreRow } from './highScores';
import type { ScoreStore } from './MatchStore';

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

/** Counts the session's matches into `book`; returns the stop. `onbest` hears each match's new best, or null. */
export function keepScores(session: MatchSession, setup: Setup, book: ScoreBook, onbest: (best: NewBest | null) => void = () => {}): () => void {
  const row = rowOf(setup);
  let seed = session.seed;
  let counted = false;
  const tell = (): void => {
    if (session.seed !== seed) {
      seed = session.seed; // Play again: a new match
      counted = false;
      onbest(null);
    }
    if (counted || row === null) return;
    const view = session.view;
    if (!view.isOver) return;
    counted = true;
    const person = view.seats.find((seat) => seat.who.kind === 'person');
    onbest(person ? book.record(row, person.totals.grand) : null);
  };
  tell();
  return session.subscribe(tell);
}
