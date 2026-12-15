<script lang="ts">
  // Boundary: the screen the navigation is on (D-041) — the main menu, the new game with its question
  // while a match is kept, the match. A match gets a session of its own from the root's `play`, made
  // when the match opens — new, or the kept one continued — and closed when it is left, so nothing of
  // a left match plays on (step 015); its record is kept after every action (D-047), and a kept match
  // that no longer plays is dropped and said once. Its end counts in the high scores (D-048), whose
  // screen opens from the menu.
  // In the match, holds its view and the selection and routes every key and tap through the
  // selection (selection.ts) to the session, reading the view again whenever the session says it
  // changed. The keys of D-026 are taken from the whole window, their default prevented, only on the
  // match: the menus and the dialogs keep the browser's own keys. Enter and Space
  // on a control the keyboard focused are that control's (D-044). The main menu offers to install the
  // game and a new version; only there, so never mid-turn (D-045).
  import { onDestroy, untrack } from 'svelte';
  import { version } from '@yacht/engine';
  import { t } from './strings';
  import type { MatchSession } from './match/MatchSession';
  import MatchScreen from './match/MatchScreen.svelte';
  import { START, next, type Input, type Key } from './match/selection';
  import { reducedMotion } from './match/motionPreference';
  import { keptBits, rollMotion, type RollMotion } from './match/rollMotion';
  import MainMenu from './menu/MainMenu.svelte';
  import NewGame from './menu/NewGame.svelte';
  import HighScores from './menu/HighScores.svelte';
  import Opponents from './menu/Opponents.svelte';
  import Settings from './menu/Settings.svelte';
  import Rules from './menu/Rules.svelte';
  import { SettingsBook } from './settings/SettingsBook';
  import { DEFAULT_SETTINGS } from './settings/settings';
  import Question from './menu/Question.svelte';
  import type { Setup } from './menu/setup';
  import * as nav from './navigation';
  import { installOffer } from './pwa/offers';
  import { NO_INSTALL, NO_UPDATES, type InstallSource, type UpdateSource } from './pwa/sources';
  import { keep } from './save/keeper';
  import { NO_SCORES, type NewBest } from './save/highScores';
  import { NO_STORE, noStore, type MatchStore } from './save/MatchStore';
  import type { MatchRecord } from './save/record';
  import { NO_RESULTS } from './save/results';
  import { ResultBook, ScoreBook, keepScores } from './save/scoreKeeper';
  import { keptMatch } from './strings';

  interface Props {
    start: nav.Screen;
    /** A session for a new match of `setup`, or for the kept match `from` (it throws if that no longer plays). */
    play: (setup: Setup, from?: MatchRecord) => MatchSession;
    pwa?: { install: InstallSource; updates: UpdateSource };
    /** Where the kept match lives, and what it held when the page opened (D-047). */
    store?: MatchStore;
    kept?: MatchRecord | null;
    /** What was kept no longer was a match: dropped, to be said once. */
    dropped?: boolean;
    /** The high scores, as read when the page opened (D-048). */
    book?: ScoreBook;
    /** Your record against each opponent, as read when the page opened (D-050). */
    resultBook?: ResultBook;
    /** The settings, as read when the page opened (D-051). */
    settingsBook?: SettingsBook;
    /** The version and the day it was built, for Settings' About. */
    about?: { readonly version: string; readonly built: string | null };
  }
  let { start, play, pwa = { install: NO_INSTALL, updates: NO_UPDATES }, store = NO_STORE, kept: keptAtStart = null, dropped: droppedAtStart = false, book = new ScoreBook(NO_SCORES, noStore()), resultBook = new ResultBook(NO_RESULTS, noStore()), settingsBook = new SettingsBook(DEFAULT_SETTINGS, noStore()), about = { version: '', built: null } }: Props = $props();

  let kept = $state.raw<MatchRecord | null>(untrack(() => keptAtStart));
  let dropped = $state(untrack(() => droppedAtStart));
  let stopKeeping: () => void = () => {};
  let stopScores: () => void = () => {};
  /** The table as the screens show it: read again after each change the book makes. */
  let scores = $state.raw(untrack(() => book.scores));
  let results = $state.raw(untrack(() => resultBook.results));
  let settings = $state.raw(untrack(() => settingsBook.settings));

  /** Settings' clearing, once its question is answered Clear (D-051). */
  function clearing(what: nav.Clearing): void {
    if (what === 'scores') {
      book.clear();
      scores = book.scores;
    } else if (what === 'results') {
      resultBook.clear();
      results = resultBook.results;
    } else {
      kept = null;
      void store.clear().catch(() => {});
    }
  }
  /** The match's new best, for its end; null until it sets one. */
  let best = $state.raw<NewBest | null>(null);

  let pwaChanges = $state(0);
  $effect(() => pwa.install.subscribe(() => (pwaChanges += 1)));
  $effect(() => pwa.updates.subscribe(() => (pwaChanges += 1)));
  const install = $derived.by(() => {
    void pwaChanges;
    return installOffer(pwa.install.facts());
  });
  const updateReady = $derived.by(() => {
    void pwaChanges;
    return pwa.updates.ready();
  });

  let screen = $state.raw<nav.Screen>(nav.MENU);
  let session = $state.raw<MatchSession | null>(null);
  let selection = $state.raw(START);

  /**
   * The person's last roll as it moves, and whether its dice are still in the air (D-059): from the
   * roll's command until the last die lands every input but Escape is dropped, and the screen
   * withholds the result. Under reduced motion nothing waits. Ended by its timer, or at once when the
   * match is left or entered.
   */
  let roll = $state.raw<RollMotion | null>(null);
  let landing = $state(false);
  let rolls = 0;
  let timers: ReturnType<typeof setTimeout>[] = [];
  function settle(): void {
    timers.forEach(clearTimeout);
    timers = [];
    roll = null;
    landing = false;
  }
  onDestroy(settle);

  function rolled(kept: number): void {
    settle();
    const motion = rollMotion(++rolls, kept);
    roll = motion;
    const still = reducedMotion();
    landing = !still && motion.landed > 0;
    timers.push(
      setTimeout(
        () => {
          landing = false;
          roll = null;
        },
        still ? 0 : motion.landed,
      ),
    );
  }

  untrack(() => go(start));

  /**
   * Moves to `to`: a match entered gets a session, new or continued, and is kept from then on; a
   * match left has its session closed. A kept match that does not play is dropped: the menu instead.
   */
  function go(to: nav.Screen): void {
    if (screen.kind === 'match' || to.kind === 'match') settle();
    if (screen.kind === 'match' && to.kind !== 'match') {
      stopKeeping();
      stopScores();
      session?.close();
      session = null;
    }
    if (to.kind === 'match' && screen.kind !== 'match') {
      try {
        session = play(to.setup, to.from ?? undefined);
      } catch {
        kept = null;
        dropped = true;
        void store.clear().catch(() => {});
        screen = nav.MENU;
        return;
      }
      dropped = false;
      stopKeeping = keep(session, to.setup, store, (record) => (kept = record));
      best = null;
      stopScores = keepScores(
        session,
        to.setup,
        book,
        (b) => {
          best = b;
          scores = book.scores;
          results = resultBook.results;
        },
        resultBook,
      );
      selection = START;
    }
    screen = to;
  }

  let changes = $state(0);
  $effect(() => session?.subscribe(() => (changes += 1)));
  const view = $derived.by(() => {
    void changes; // read the session again after every change it told of
    return session?.view ?? null;
  });

  function toMenu(): void {
    go(nav.menu(screen));
  }

  function act(input: Input): void {
    if (!session || !view) return;
    if (landing && !(input.kind === 'key' && input.key === 'Escape')) return;
    const step = next(selection, view, input);
    selection = step.selection;
    if (step.command?.kind === 'roll') {
      const kept = keptBits(view.dice?.map((d) => d.held) ?? []); // what the roll keeps, before it
      session.run(step.command);
      rolled(kept);
    } else if (step.command) session.run(step.command);
    if (step.menu) toMenu();
  }

  const KEYS: Readonly<Record<string, Key>> = {
    ' ': 'Space',
    ArrowLeft: 'ArrowLeft',
    ArrowRight: 'ArrowRight',
    ArrowUp: 'ArrowUp',
    ArrowDown: 'ArrowDown',
    Enter: 'Enter',
    Escape: 'Escape',
  };

  /** A control the keyboard brought the focus to: the browser shows it as focused (`:focus-visible`); a tap leaves none. */
  const keyboardFocused = (target: EventTarget | null): boolean =>
    target instanceof Element && target.matches('button, input, select, textarea, a[href]') && target.matches(':focus-visible');

  function onkeydown(event: KeyboardEvent): void {
    if (screen.kind !== 'match') return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = KEYS[event.key];
    if (!key) return;
    if ((key === 'Enter' || key === 'Space') && keyboardFocused(event.target)) return; // the control's own (D-044)
    event.preventDefault();
    act({ kind: 'key', key });
  }
</script>

<svelte:window {onkeydown} />

<svelte:head>
  <title>{t('app.title')}</title>
</svelte:head>

<div data-engine-version={version()}>
  {#if screen.kind === 'menu'}
    <MainMenu
      onnew={(opponent) => go(nav.newGame(screen, opponent))}
      {install}
      {updateReady}
      oninstall={() => void pwa.install.prompt()}
      onupdate={() => pwa.updates.apply()}
      canContinue={kept !== null}
      oncontinue={() => kept && go(nav.continueMatch(screen, kept))}
      {dropped}
      onscores={() => go(nav.highScores(screen))}
      onopponents={() => go(nav.opponents(screen))}
      onsettings={() => go(nav.settings(screen))}
      onrules={() => go(nav.rulesScreen(screen))}
    />
  {:else if screen.kind === 'rules'}
    <Rules rules={screen.rules} onswitch={(r) => go(nav.showRules(screen, r))} onback={() => go(nav.back(screen))} />
  {:else if screen.kind === 'settings'}
    <Settings
      {settings}
      has={{ scores: Object.keys(scores).length > 0, results: Object.keys(results).length > 0, match: kept !== null }}
      match={kept ? keptMatch(kept) : ''}
      {about}
      asking={screen.asking}
      onchange={(changes) => {
        settingsBook.change(changes);
        settings = settingsBook.settings;
      }}
      onask={(what) => go(nav.askSettings(screen, what))}
      onconfirm={() => {
        if (screen.kind === 'settings' && screen.asking) clearing(screen.asking);
        go(nav.answerSettings(screen));
      }}
      oncancel={() => go(nav.answerSettings(screen))}
      onback={() => go(nav.back(screen))}
    />
  {:else if screen.kind === 'opponents'}
    <Opponents
      shown={screen.shown}
      {results}
      onshow={(id) => go(nav.showOpponent(screen, id))}
      onback={() => go(nav.back(screen))}
      onplay={(mode) => go(nav.playOpponent(screen, mode))}
    />
  {:else if screen.kind === 'scores'}
    <HighScores
      {scores}
      asking={screen.asking}
      onback={() => go(nav.back(screen))}
      onclear={() => go(nav.askClear(screen))}
      onconfirm={() => {
        book.clear();
        scores = book.scores;
        go(nav.answerClear(screen));
      }}
      oncancel={() => go(nav.answerClear(screen))}
    />
  {:else if screen.kind === 'newGame'}
    <NewGame
      step={screen.step}
      setup={screen.setup}
      onmode={(mode) => go(nav.chooseMode(screen, mode))}
      onrules={(rules) => go(nav.chooseRules(screen, rules))}
      onopponent={(opponent) => go(nav.chooseOpponent(screen, opponent))}
      onplayers={(players) => go(nav.choosePlayers(screen, players))}
      onname={(i, name) => go(nav.chooseName(screen, i, name))}
      onnext={() => go(nav.next(screen))}
      onback={() => go(nav.back(screen))}
      onstart={() => go(nav.start(screen, kept !== null))}
    />
    <Question
      open={screen.asking}
      title={t('ask.title')}
      text={t('ask.text', { match: kept ? keptMatch(kept) : '' })}
      confirm={t('ask.start')}
      onconfirm={() => go(nav.start(screen, true))}
      oncancel={() => go(nav.cancelStart(screen))}
    />
  {:else if view}
    <MatchScreen {view} {selection} {act} onmenu={toMenu} {best} {settings} {roll} {landing} />
  {/if}
</div>
