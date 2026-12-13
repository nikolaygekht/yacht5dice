// Boundary: where the game keeps things on this device — the kept match (D-047), the high scores
// (D-048), your record against each opponent (D-050) and the settings (D-051), each one value under
// its own key of the browser's IndexedDB. Read back as plain data: what it is, is the parse
// functions' to say. The first save asks the browser to keep the site's storage
// (`navigator.storage.persist()`), so a tab's data is not cleared under pressure (BUILD-PLAN §3.3,
// R4). The only place IndexedDB appears.
import type { StoredScores } from './highScores';
import type { MatchRecord } from './record';
import type { StoredResults } from './results';
import type { StoredSettings } from '../settings/settings';

export interface Store<T> {
  /** What was kept, as stored; null if nothing. */
  load(): Promise<unknown>;
  save(value: T): Promise<void>;
  clear(): Promise<void>;
}

export type MatchStore = Store<MatchRecord>;
export type ScoreStore = Store<StoredScores>;
export type ResultStore = Store<StoredResults>;
export type SettingsStore = Store<StoredSettings>;

/** What each key holds. The database's version stays 1: a key is not a schema change. */
export interface Keys {
  readonly match: MatchRecord;
  readonly scores: StoredScores;
  readonly results: StoredResults;
  readonly settings: StoredSettings;
}

const DB = 'yacht-dice';
const STORE = 'kept';

function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error('IndexedDB request failed'));
  });
}

/** The value under `key`; `persist` is the browser's `navigator.storage.persist`, asked once a store, at its first save. */
export function idbStore<K extends keyof Keys = 'match'>(factory: IDBFactory, persist: () => Promise<boolean> = () => Promise.resolve(false), key: K = 'match' as K): Store<Keys[K]> {
  let db: Promise<IDBDatabase> | null = null;
  let asked = false;
  const open = (): Promise<IDBDatabase> => {
    db ??= new Promise((resolve, reject) => {
      const r = factory.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => {
        db = null;
        reject(r.error ?? new Error('IndexedDB could not be opened'));
      };
    });
    return db;
  };
  const store = async (mode: IDBTransactionMode) => (await open()).transaction(STORE, mode).objectStore(STORE);
  return {
    async load() {
      return (await request((await store('readonly')).get(key))) ?? null;
    },
    async save(value) {
      if (!asked) {
        asked = true;
        void persist().catch(() => false);
      }
      await request((await store('readwrite')).put(value, key));
    },
    async clear() {
      await request((await store('readwrite')).delete(key));
    },
  };
}

/** No storage (tests, or a browser without IndexedDB): nothing is kept. */
export function noStore<T>(): Store<T> {
  return { load: () => Promise.resolve(null), save: () => Promise.resolve(), clear: () => Promise.resolve() };
}

export const NO_STORE: MatchStore = noStore();
