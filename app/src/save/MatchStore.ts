// Boundary: where the kept match lives (D-047) — one record in the browser's IndexedDB, on this
// device. Read back as plain data: whether it is a record is parseRecord's to say. The first save
// asks the browser to keep the site's storage (`navigator.storage.persist()`), so a tab's data is not
// cleared under pressure (BUILD-PLAN §3.3, R4). The only place IndexedDB appears.
import type { MatchRecord } from './record';

export interface MatchStore {
  /** What was kept, as stored; null if nothing. */
  load(): Promise<unknown>;
  save(record: MatchRecord): Promise<void>;
  clear(): Promise<void>;
}

const DB = 'yacht-dice';
const STORE = 'kept';
const KEY = 'match';

function request<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error ?? new Error('IndexedDB request failed'));
  });
}

/** `persist` is the browser's `navigator.storage.persist`, asked once, at the first save. */
export function idbStore(factory: IDBFactory, persist: () => Promise<boolean> = () => Promise.resolve(false)): MatchStore {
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
      return (await request((await store('readonly')).get(KEY))) ?? null;
    },
    async save(record) {
      if (!asked) {
        asked = true;
        void persist().catch(() => false);
      }
      await request((await store('readwrite')).put(record, KEY));
    },
    async clear() {
      await request((await store('readwrite')).delete(KEY));
    },
  };
}

/** No storage (tests, or a browser without IndexedDB): nothing is kept. */
export const NO_STORE: MatchStore = { load: () => Promise.resolve(null), save: () => Promise.resolve(), clear: () => Promise.resolve() };
