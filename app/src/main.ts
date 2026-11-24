// The composition root: the fonts and styles, the launch read from the address, the session with
// the real seed source, the screen mounted on the page. Nothing else constructs a boundary.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/700.css';
import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { parseLaunch } from './launch';
import { MatchSession } from './match/MatchSession';
import { cryptoSeed } from './seed';

const target = document.getElementById('app');
if (!target) {
  throw new Error('index.html has no #app element');
}

const launch = parseLaunch(location.search);
const session = new MatchSession({ rules: launch.rules, seed: launch.seed ?? cryptoSeed(), seeds: cryptoSeed });
mount(App, { target, props: { session } });
