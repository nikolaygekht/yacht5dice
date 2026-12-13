// The settings kept (D-051): IndexedDB holds them beside the rest under their own key; the book
// changes them at once and saves behind; storage that fails never stops them; your record clears
// (layers 2–3).
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { idbStore, type SettingsStore } from '../../../src/save/MatchStore';
import { NO_RESULTS, parseResults } from '../../../src/save/results';
import { ResultBook } from '../../../src/save/scoreKeeper';
import { SettingsBook } from '../../../src/settings/SettingsBook';
import { DEFAULT_SETTINGS, parseSettings, storedSettings, type StoredSettings } from '../../../src/settings/settings';
import { settle } from '../../support/paces';

describe('the settings kept (D-051)', () => {
  it('IndexedDB: under their own key, read back by a new connection', async () => {
    const factory = new IDBFactory();
    await idbStore(factory, undefined, 'settings').save(storedSettings({ ...DEFAULT_SETTINGS, pace: 'slow' }));
    expect(parseSettings(await idbStore(factory, undefined, 'settings').load())).toEqual({ ...DEFAULT_SETTINGS, pace: 'slow' });
    expect(await idbStore(factory).load()).toBeNull(); // the kept match's key untouched
  });

  it('a change acts at once and is saved', () => {
    const saved: StoredSettings[] = [];
    const store: SettingsStore = { load: () => Promise.resolve(null), save: (s) => (saved.push(s), Promise.resolve()), clear: () => Promise.resolve() };
    const book = new SettingsBook(DEFAULT_SETTINGS, store);
    book.change({ pace: 'fast', keys: false });
    expect(book.settings).toEqual({ ...DEFAULT_SETTINGS, pace: 'fast', keys: false });
    expect(saved).toEqual([storedSettings(book.settings)]);
  });

  it('storage that fails: the change still acts, nothing thrown (layer 3)', async () => {
    const broken: SettingsStore = { load: () => Promise.reject(new Error('gone')), save: () => Promise.reject(new Error('full')), clear: () => Promise.reject(new Error('gone')) };
    const book = new SettingsBook(DEFAULT_SETTINGS, broken);
    book.change({ boxHints: false });
    await settle();
    expect(book.settings.boxHints).toBe(false);
  });

  it('your record cleared: empty, and saved so', async () => {
    const factory = new IDBFactory();
    const results = new ResultBook({ margo: { 'battle.classic': { won: 1, lost: 0, drawn: 0, best: 200 } } }, idbStore(factory, undefined, 'results'));
    results.clear();
    expect(results.results).toEqual(NO_RESULTS);
    await settle();
    expect(parseResults(await idbStore(factory, undefined, 'results').load())).toEqual(NO_RESULTS);
  });
});
