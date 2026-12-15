// The composition root: the fonts and styles, the launch read from the address, the bot's worker
// (started with the app, so its cold start hides behind the person's first turn; terminated if it
// fails, the page deciding from then on — D-030), the factory of a session per match with the real
// seed source and pace (step 015), the first screen — the menu, or the match the address names
// (D-041) — mounted on the page; the service worker registered, so the game plays offline (step 021);
// the kept match, the high scores, your record against each and the settings read from IndexedDB
// before the menu shows (D-047, D-048, D-050, D-051); the bot's pace read from the settings at each
// beat. Nothing else constructs a boundary.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/700.css';
import './app.css';
import { mount } from 'svelte';
import { registerSW } from 'virtual:pwa-register';
import App from './App.svelte';
import { LocalDecider } from './bot/LocalDecider';
import { WorkerDecider } from './bot/WorkerDecider';
import { parseLaunch } from './launch';
import { MatchSession } from './match/MatchSession';
import { DEFAULT_SETUP, lineUpOf, type Setup } from './menu/setup';
import { MENU, matchOf } from './navigation';
import { browserInstall, workerUpdates } from './pwa/sources';
import { NO_SCORES, parseHighScores } from './save/highScores';
import { idbStore, noStore, NO_STORE, type ResultStore, type ScoreStore, type SettingsStore } from './save/MatchStore';
import { parseRecord, type MatchRecord } from './save/record';
import { NO_RESULTS, parseResults } from './save/results';
import { ResultBook, ScoreBook } from './save/scoreKeeper';
import { SettingsBook } from './settings/SettingsBook';
import { DEFAULT_SETTINGS, beatMs, parseSettings } from './settings/settings';
import { timerPace } from './match/Pace';
import { reducedMotion } from './match/motionPreference';
import { cryptoSeed } from './seed';

const target = document.getElementById('app');
if (!target) {
  throw new Error('index.html has no #app element');
}

function startWorker(): Worker | null {
  try {
    return new Worker(new URL('./bot/bot.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null; // the page decides (D-030)
  }
}

const launch = parseLaunch(location.search);
const worker = startWorker();
const decider = new WorkerDecider(worker, new LocalDecider(), () => worker?.terminate());
/** Set once the settings are read; until then, D-028's beat. */
let settingsBook: SettingsBook | null = null;
const pace = timerPace(() => beatMs(settingsBook?.settings.pace ?? DEFAULT_SETTINGS.pace), () => !reducedMotion(window));
/** The address's seed plays its own match only, the first one; every other match draws its seed. */
let seed = launch.start === 'match' ? launch.seed : null;

/** A new match of `setup`, or the kept match `from` played again (throws if it no longer plays). */
function play(setup: Setup, from?: MatchRecord): MatchSession {
  const session = new MatchSession({
    rules: setup.rules,
    lineUp: lineUpOf(setup),
    debug: launch.debug,
    seed: from?.seed ?? seed ?? cryptoSeed(),
    seeds: cryptoSeed,
    decider,
    pace,
    ...(from ? { acts: from.acts } : {}),
  });
  seed = null;
  return session;
}

const start =
  launch.start === 'match'
    ? matchOf({
        ...DEFAULT_SETUP,
        mode: launch.opponent ? (launch.duplicate ? 'duplicate' : 'battle') : 'freeGame',
        rules: launch.rules,
        opponent: launch.opponent ?? DEFAULT_SETUP.opponent,
      })
    : MENU;
// before the app mounts: the browser may offer its install prompt as soon as the page loads
const pwa = { install: browserInstall(window), updates: workerUpdates(registerSW) };
const persist = () => navigator.storage?.persist?.() ?? Promise.resolve(false);
const store = typeof indexedDB === 'undefined' ? NO_STORE : idbStore(indexedDB, persist);
const scoreStore: ScoreStore = typeof indexedDB === 'undefined' ? noStore() : idbStore(indexedDB, persist, 'scores');
const resultStore: ResultStore = typeof indexedDB === 'undefined' ? noStore() : idbStore(indexedDB, persist, 'results');
const settingsStore: SettingsStore = typeof indexedDB === 'undefined' ? noStore() : idbStore(indexedDB, persist, 'settings');

void (async () => {
  // both read at once: the first screen waits for the slower, not for the two in turn
  const [stored, table, record, set] = await Promise.all(
    [store, scoreStore, resultStore, settingsStore].map((s) => s.load().catch(() => null)),
  );
  const kept = parseRecord(stored);
  const dropped = stored !== null && kept === null; // there was something, and it is no match
  if (dropped) await store.clear().catch(() => {});
  // a table that does not read is started afresh: the first new best writes over it
  const book = new ScoreBook(parseHighScores(table) ?? NO_SCORES, scoreStore);
  const resultBook = new ResultBook(parseResults(record) ?? NO_RESULTS, resultStore);
  settingsBook = new SettingsBook(parseSettings(set) ?? DEFAULT_SETTINGS, settingsStore);
  const about = { version: String(import.meta.env.VITE_APP_VERSION ?? ''), built: (import.meta.env.VITE_BUILD_DAY as string | undefined) ?? null };
  mount(App, { target, props: { start, play, pwa, store, kept, dropped, book, resultBook, settingsBook, about } });
})();
