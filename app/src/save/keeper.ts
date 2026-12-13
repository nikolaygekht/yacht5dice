// Controller: keeps a session's match (D-047) — after every change the session tells of, its record
// is saved if it has new actions; once the match is over, or a new one has none yet, nothing is kept.
// The store's failures are swallowed: the game plays on, unkept, rather than stopping.
import type { MatchSession } from '../match/MatchSession';
import type { Setup } from '../menu/setup';
import type { MatchStore } from './MatchStore';
import type { MatchRecord } from './record';

/** Starts keeping; returns the stop. `onkept` hears what is kept now — the record, or null. */
export function keep(session: MatchSession, setup: Setup, store: MatchStore, onkept: (kept: MatchRecord | null) => void = () => {}): () => void {
  let saved = -1;
  let seed = session.seed;
  const tell = (): void => {
    const acts = session.acts;
    if (session.seed !== seed) {
      seed = session.seed; // Play again: a new match
      saved = -1;
    }
    if (session.view.isOver || acts.length === 0) {
      if (saved !== 0) store.clear().catch(() => {});
      saved = 0;
      onkept(null);
      return;
    }
    if (acts.length === saved) return;
    saved = acts.length;
    const record: MatchRecord = { format: 1, setup, seed: session.seed, acts: [...acts] };
    store.save(record).catch(() => {});
    onkept(record);
  };
  tell();
  return session.subscribe(tell);
}
