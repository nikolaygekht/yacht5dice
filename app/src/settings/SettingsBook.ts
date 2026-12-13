// Controller: the settings as the game plays (D-051) — in memory, read once when the page opens, so
// the pace and the screens read them at once; each change saved behind it. The store's failures are
// swallowed: the settings act, in memory only.
import type { SettingsStore } from '../save/MatchStore';
import { storedSettings, type Settings } from './settings';

export class SettingsBook {
  #settings: Settings;
  readonly #store: SettingsStore;

  constructor(settings: Settings, store: SettingsStore) {
    this.#settings = settings;
    this.#store = store;
  }

  get settings(): Settings {
    return this.#settings;
  }

  /** One setting or more changed, saved. */
  change(changes: Partial<Settings>): void {
    this.#settings = { ...this.#settings, ...changes };
    this.#store.save(storedSettings(this.#settings)).catch(() => {});
  }
}
