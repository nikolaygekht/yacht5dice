// The kept match's storage and its keeper (D-047): IndexedDB (over fake-indexeddb) saves, loads and
// clears the one record and asks once for persistent storage; the keeper saves after each action,
// keeps nothing once the match is over or a new one has no action yet, and storage that fails never
// stops the game (layers 2–3).
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { MatchSession } from '../../../src/match/MatchSession';
import { DEFAULT_SETUP, type Setup } from '../../../src/menu/setup';
import { keep } from '../../../src/save/keeper';
import { idbStore, type MatchStore } from '../../../src/save/MatchStore';
import { parseRecord, type MatchRecord } from '../../../src/save/record';
import { scriptedMode, dice, type Script } from '../../support/scripted';
import { session } from '../../support/sessions';

const record: MatchRecord = { format: 1, setup: DEFAULT_SETUP, seed: 7, acts: [{ kind: 'roll', keep: 0 }] };

describe('idbStore — one kept match in IndexedDB', () => {
  it('nothing at first; then what was saved, the last of it; nothing once cleared', async () => {
    const store = idbStore(new IDBFactory());
    expect(await store.load()).toBeNull();
    await store.save(record);
    await store.save({ ...record, acts: [...record.acts, { kind: 'write', box: 'chance' }] });
    expect(parseRecord(await store.load())?.acts).toHaveLength(2);
    await store.clear();
    expect(await store.load()).toBeNull();
  });

  it('survives a new connection, as a reload would make', async () => {
    const factory = new IDBFactory();
    await idbStore(factory).save(record);
    expect(parseRecord(await idbStore(factory).load())).toEqual(record);
  });

  it('asks the browser once to keep the storage, at the first save', async () => {
    let asked = 0;
    const store = idbStore(new IDBFactory(), () => {
      asked += 1;
      return Promise.resolve(true);
    });
    await store.save(record);
    await store.save(record);
    expect(asked).toBe(1);
  });
});

/** A store in memory, recording what it was told. */
class MemoryStore implements MatchStore {
  kept: MatchRecord | null = null;
  saves = 0;
  load = () => Promise.resolve(this.kept);
  save = (r: MatchRecord) => {
    this.saves += 1;
    this.kept = r;
    return Promise.resolve();
  };
  clear = () => {
    this.kept = null;
    return Promise.resolve();
  };
}

const solo: Setup = { ...DEFAULT_SETUP, mode: 'freeGame', players: 'solo' };
const thirteen: Script = Array.from({ length: 13 }, () => [dice('33355'), dice('33355'), dice('33355')]);

describe('keep — the session’s match kept after every action', () => {
  it('each roll and write saved, the record the session’s own; at the end nothing kept', async () => {
    const store = new MemoryStore();
    const s = session({ rules: 'classic', mode: scriptedMode(thirteen) });
    const heard: (MatchRecord | null)[] = [];
    keep(s, solo, store, (r) => heard.push(r));
    expect(store.kept).toBeNull(); // nothing played yet
    s.run({ kind: 'roll' });
    expect(store.kept).toEqual({ format: 1, setup: solo, seed: s.seed, acts: [{ kind: 'roll', keep: 0 }] });
    s.run({ kind: 'hold', die: 0 }); // a hold alone is no action
    expect(store.saves).toBe(1);
    s.run({ kind: 'roll' });
    expect(store.kept?.acts.at(-1)).toEqual({ kind: 'roll', keep: 1 });
    s.run({ kind: 'write', box: 'fullHouse' });
    expect(store.kept?.acts).toEqual(s.acts);
    for (const box of ['aces', 'twos', 'threes', 'fours', 'fives', 'sixes', 'threeOfAKind', 'fourOfAKind', 'smallStraight', 'largeStraight', 'yacht', 'chance'] as const) {
      s.run({ kind: 'roll' });
      s.run({ kind: 'write', box });
    }
    expect(s.view.isOver).toBe(true);
    expect(store.kept).toBeNull();
    expect(heard.at(-1)).toBeNull();
  });

  it('a kept match resumed and kept on: the same record grows', async () => {
    const store = new MemoryStore();
    const first = session({ rules: 'classic', mode: scriptedMode(thirteen) });
    keep(first, solo, store);
    first.run({ kind: 'roll' });
    first.run({ kind: 'write', box: 'fullHouse' });
    const kept = store.kept as MatchRecord;
    const again = new MatchSession({ rules: 'classic', lineUp: { mode: 'freeGame', seats: [{ kind: 'person' }] }, debug: false, seed: kept.seed, seeds: () => 9, decider: { decide: () => Promise.reject(new Error('no bot')) }, pace: { wait: () => Promise.resolve() }, mode: scriptedMode(thirteen), acts: kept.acts });
    keep(again, solo, store);
    again.run({ kind: 'roll' });
    expect(store.kept?.acts).toEqual([...kept.acts, { kind: 'roll', keep: 0 }]);
  });

  it('storage that fails: the game plays on, nothing thrown (layer 3)', async () => {
    const broken: MatchStore = { load: () => Promise.reject(new Error('gone')), save: () => Promise.reject(new Error('full')), clear: () => Promise.reject(new Error('gone')) };
    const s = session({ rules: 'classic', mode: scriptedMode(thirteen) });
    keep(s, solo, broken);
    expect(() => {
      s.run({ kind: 'roll' });
      s.run({ kind: 'write', box: 'chance' });
    }).not.toThrow();
    await new Promise((r) => setTimeout(r, 0)); // no unhandled rejection
    expect(s.view.round).toBe(2);
  });
});
