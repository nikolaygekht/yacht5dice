// The composition root: the fonts and styles, the launch read from the address, the bot's worker
// (started with the app, so its cold start hides behind the person's first turn; terminated if it
// fails, the page deciding from then on — D-030), the session with the real seed source and pace, the
// screen mounted on the page. Nothing else constructs a boundary.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/700.css';
import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { LocalDecider } from './bot/LocalDecider';
import { WorkerDecider } from './bot/WorkerDecider';
import { parseLaunch } from './launch';
import { lineUpFor } from './match/lineUp';
import { MatchSession } from './match/MatchSession';
import { timerPace } from './match/Pace';
import { cryptoSeed } from './seed';

/** The beat of a bot's turn on screen (D-028: about 0.7 s, tuned by hand). */
const BEAT_MS = 700;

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
const session = new MatchSession({
  rules: launch.rules,
  lineUp: lineUpFor(launch.opponent),
  debug: launch.debug,
  seed: launch.seed ?? cryptoSeed(),
  seeds: cryptoSeed,
  decider,
  pace: timerPace(BEAT_MS),
});
mount(App, { target, props: { session } });
