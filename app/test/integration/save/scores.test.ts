// The high scores as the game plays (D-048): IndexedDB keeps the table beside the kept match; the book
// records a new best and saves it, clears every row; the keeper counts a session's match once at its
// end — the person's total in the match's row, a Battle lost too, Play again a new match, face to face
// in none — and storage that fails never stops the game (layers 2–3).
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { LocalDecider } from '../../../src/bot/LocalDecider';
import { MatchSession } from '../../../src/match/MatchSession';
import { DEFAULT_SETUP, type Setup } from '../../../src/menu/setup';
import { NO_SCORES, parseHighScores, storedScores, type NewBest, type StoredScores } from '../../../src/save/highScores';
import { idbStore, type ScoreStore } from '../../../src/save/MatchStore';
import { parseRecord, type MatchRecord } from '../../../src/save/record';
import { NO_RESULTS, parseResults, storedResults, type StoredResults } from '../../../src/save/results';
import { ResultBook, ScoreBook, keepScores } from '../../../src/save/scoreKeeper';
import { instantPace, settle } from '../../support/paces';
import { dice, scriptedMode, type Script } from '../../support/scripted';
import { session } from '../../support/sessions';

const record: MatchRecord = { format: 1, setup: DEFAULT_SETUP, seed: 7, acts: [{ kind: 'roll', keep: 0 }] };

describe('idbStore — the high scores beside the kept match', () => {
  it('each key its own value; clearing one leaves the other; a new connection reads both', async () => {
    const factory = new IDBFactory();
    const match = idbStore(factory);
    const scores = idbStore(factory, undefined, 'scores');
    expect(await scores.load()).toBeNull();
    await match.save(record);
    await scores.save(storedScores({ 'solo.classic': 271 }));
    await match.clear();
    expect(await idbStore(factory).load()).toBeNull();
    expect(parseHighScores(await idbStore(factory, undefined, 'scores').load())).toEqual({ 'solo.classic': 271 });
    await scores.save(storedScores(NO_SCORES));
    await idbStore(factory).save(record);
    expect(parseRecord(await match.load())).toEqual(record);
    const results = idbStore(factory, undefined, 'results');
    await results.save(storedResults({ margo: { 'battle.classic': { won: 1, lost: 0, drawn: 0, best: 250 } } }));
    expect(parseResults(await idbStore(factory, undefined, 'results').load())).toEqual({ margo: { 'battle.classic': { won: 1, lost: 0, drawn: 0, best: 250 } } });
    expect(parseHighScores(await scores.load())).toEqual(NO_SCORES); // each key its own
  });
});

/** A store in memory, holding what it was told last. */
class MemoryScores implements ScoreStore {
  kept: StoredScores | null = null;
  saves = 0;
  load = () => Promise.resolve(this.kept);
  save = (s: StoredScores) => {
    this.saves += 1;
    this.kept = s;
    return Promise.resolve();
  };
  clear = () => {
    this.kept = null;
    return Promise.resolve();
  };
}

describe('ScoreBook — the table in memory, saved behind each change', () => {
  it('a new best saved; one that is not, not saved; clear empties every row', () => {
    const store = new MemoryScores();
    const book = new ScoreBook({ 'battle.color': 301 }, store);
    expect(book.record('battle.color', 314)).toEqual({ row: 'battle.color', previous: 301 });
    expect(book.record('battle.color', 300)).toBeNull();
    expect(book.record('solo.classic', 0)).toEqual({ row: 'solo.classic', previous: null });
    expect(book.scores).toEqual({ 'battle.color': 314, 'solo.classic': 0 });
    expect(store.saves).toBe(2);
    expect(store.kept).toEqual(storedScores(book.scores));
    book.clear();
    expect(book.scores).toEqual(NO_SCORES);
    expect(store.kept).toEqual(storedScores(NO_SCORES));
  });

  it('storage that fails: the table still changes in memory, nothing thrown (layer 3)', async () => {
    const broken: ScoreStore = { load: () => Promise.reject(new Error('gone')), save: () => Promise.reject(new Error('full')), clear: () => Promise.reject(new Error('gone')) };
    const book = new ScoreBook(NO_SCORES, broken);
    expect(book.record('solo.color', 342)).toEqual({ row: 'solo.color', previous: null });
    book.clear();
    await settle(); // no unhandled rejection
    expect(book.scores).toEqual(NO_SCORES);
  });
});

const solo: Setup = { ...DEFAULT_SETUP, mode: 'freeGame', players: 'solo' };
const thirteen: Script = Array.from({ length: 13 }, () => [dice('33355'), dice('33355'), dice('33355')]);
const BOXES = ['fullHouse', 'aces', 'twos', 'threes', 'fours', 'fives', 'sixes', 'threeOfAKind', 'fourOfAKind', 'smallStraight', 'largeStraight', 'yacht', 'chance'] as const;

/** Rolls once and writes each box in turn, to the match's end. */
function playOut(s: MatchSession): void {
  for (const box of BOXES) {
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box });
  }
}

describe('keepScores — a session’s match counted once, at its end', () => {
  it('nothing before the end; at the end the total in its row, the first; told once', () => {
    const book = new ScoreBook(NO_SCORES, new MemoryScores());
    const s = session({ rules: 'classic', mode: scriptedMode(thirteen) });
    const heard: (NewBest | null)[] = [];
    keepScores(s, solo, book, (b) => heard.push(b));
    s.run({ kind: 'roll' });
    s.run({ kind: 'write', box: 'fullHouse' });
    expect(heard).toEqual([]);
    for (const box of BOXES.slice(1)) {
      s.run({ kind: 'roll' });
      s.run({ kind: 'write', box });
    }
    expect(s.view.isOver).toBe(true);
    const total = s.view.seats[0]?.totals.grand;
    expect(book.scores).toEqual({ 'solo.classic': total });
    expect(heard).toEqual([{ row: 'solo.classic', previous: null }]);
  });

  it('Play again: the end’s mark gone, the next match counted at its own end', () => {
    const book = new ScoreBook(NO_SCORES, new MemoryScores());
    const s = session({ rules: 'classic', mode: scriptedMode(thirteen) });
    const heard: (NewBest | null)[] = [];
    keepScores(s, solo, book, (b) => heard.push(b));
    playOut(s);
    s.run({ kind: 'again' });
    expect(heard).toEqual([{ row: 'solo.classic', previous: null }, null]);
    playOut(s); // the same dice, the same total: not a new best
    expect(heard).toEqual([{ row: 'solo.classic', previous: null }, null, null]);
  });

  it('a best already higher: nothing told but null, the table as it was', () => {
    const book = new ScoreBook({ 'solo.classic': 1000 }, new MemoryScores());
    const s = session({ rules: 'classic', mode: scriptedMode(thirteen) });
    const heard: (NewBest | null)[] = [];
    keepScores(s, solo, book, (b) => heard.push(b));
    playOut(s);
    expect(heard).toEqual([null]);
    expect(book.scores).toEqual({ 'solo.classic': 1000 });
  });

  it('face to face counts in no row, and tells no best', () => {
    const book = new ScoreBook(NO_SCORES, new MemoryScores());
    const s = session({ rules: 'classic', mode: scriptedMode(thirteen) });
    const heard: (NewBest | null)[] = [];
    keepScores(s, { ...solo, players: 'faceToFace' }, book, (b) => heard.push(b));
    playOut(s);
    expect(s.view.isOver).toBe(true);
    expect(book.scores).toEqual(NO_SCORES);
    expect(heard).toEqual([]);
  });

  it('a Battle counts the person’s total, won or lost — and the outcome against that bot, once (D-050)', { timeout: 60_000 }, async () => {
    const book = new ScoreBook(NO_SCORES, new MemoryScores());
    const saved: StoredResults[] = [];
    const results = new ResultBook(NO_RESULTS, { load: () => Promise.resolve(null), save: (r) => (saved.push(r), Promise.resolve()), clear: () => Promise.resolve() });
    const s = new MatchSession({ rules: 'classic', lineUp: { mode: 'battle', seats: [{ kind: 'person' }, { kind: 'bot', id: 'magistr' }] }, debug: false, seed: 20261213, seeds: () => 1, decider: new LocalDecider(), pace: instantPace });
    keepScores(s, { ...DEFAULT_SETUP, mode: 'battle', opponent: 'magistr' }, book, undefined, results);
    while (!s.view.isOver) {
      s.run({ kind: 'roll' });
      const open = s.view.sections.flatMap((x) => x.boxes).find((b) => b.state.kind === 'open');
      if (!open) throw new Error('no open box');
      s.run({ kind: 'write', box: open.box });
      while (!s.view.isOver && s.view.seats[1]?.onTurn) await settle();
    }
    const [mine, theirs] = s.view.seats.map((x) => x.totals.grand) as [number, number];
    expect(book.scores).toEqual({ 'battle.classic': mine });
    const outcome = mine > theirs ? 'won' : mine < theirs ? 'lost' : 'drawn';
    expect(results.results).toEqual({ magistr: { 'battle.classic': { won: 0, lost: 0, drawn: 0, [outcome]: 1, best: mine } } });
    expect(saved).toEqual([storedResults(results.results)]);
  });

  it('Free game counts against no one', () => {
    const results = new ResultBook(NO_RESULTS, { load: () => Promise.resolve(null), save: () => Promise.resolve(), clear: () => Promise.resolve() });
    const s = session({ rules: 'classic', mode: scriptedMode(thirteen) });
    keepScores(s, solo, new ScoreBook(NO_SCORES, new MemoryScores()), undefined, results);
    playOut(s);
    expect(results.results).toEqual(NO_RESULTS);
  });
});

// step 029: the outcome against a bot from the end's standings, whoever sits where (D-050) — over a
// session that is only its view: the person's seat, the outcome, the totals
describe('keepScores — the outcome against the bot', () => {
  type View = MatchSession['view'];
  const ended = (personSeat: 0 | 1, outcome: View['outcome']): MatchSession => {
    const seats = [0, 1].map((i) => ({ who: { kind: i === personSeat ? 'person' : 'bot' }, totals: { grand: i === personSeat ? 150 : 200 } }));
    const view = { isOver: true, seats, outcome } as unknown as View;
    return { seed: 1, view, subscribe: () => () => {} } as unknown as MatchSession;
  };
  const battle: Setup = { ...DEFAULT_SETUP, mode: 'battle', opponent: 'margo' };

  it.each<[string, 0 | 1, View['outcome'], 'won' | 'lost' | 'drawn']>([
    ['the bot in seat 0 wins: lost', 1, { kind: 'win', seat: 0, margin: 50 }, 'lost'],
    ['the person in seat 1 wins: won', 1, { kind: 'win', seat: 1, margin: 50 }, 'won'],
    ['level: drawn', 0, { kind: 'draw' }, 'drawn'],
  ])('%s — counted as soon as the keeper starts, the match already over', (_what, personSeat, outcome, counted) => {
    const results = new ResultBook(NO_RESULTS, { load: () => Promise.resolve(null), save: () => Promise.resolve(), clear: () => Promise.resolve() });
    const book = new ScoreBook(NO_SCORES, new MemoryScores());
    keepScores(ended(personSeat, outcome), battle, book, undefined, results);
    expect(results.results).toEqual({ margo: { 'battle.classic': { won: 0, lost: 0, drawn: 0, [counted]: 1, best: 150 } } });
    expect(book.scores).toEqual({ 'battle.classic': 150 }); // the person's total, not the bot's
  });
});
