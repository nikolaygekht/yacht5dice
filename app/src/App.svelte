<script lang="ts">
  // Boundary: the screen the navigation is on (D-041) — the main menu, the new game, the match with
  // the question before leaving it. A match gets a session of its own from the root's `play`, made
  // when the match opens and closed when it is left, so nothing of a left match plays on (step 015).
  // In the match, holds its view and the selection and routes every key and tap through the
  // selection (selection.ts) to the session, reading the view again whenever the session says it
  // changed. The keys of D-026 are taken from the whole window, their default prevented, only on the
  // match with no question open: the menus and the dialog keep the browser's own keys. Enter and Space
  // on a control the keyboard focused are that control's (D-044). The main menu offers to install the
  // game and a new version; only there, so never mid-turn (D-045).
  import { untrack } from 'svelte';
  import { version } from '@yacht/engine';
  import { t } from './strings';
  import type { MatchSession } from './match/MatchSession';
  import LeaveMatch from './match/LeaveMatch.svelte';
  import MatchScreen from './match/MatchScreen.svelte';
  import { START, next, type Input, type Key } from './match/selection';
  import MainMenu from './menu/MainMenu.svelte';
  import NewGame from './menu/NewGame.svelte';
  import type { Setup } from './menu/setup';
  import * as nav from './navigation';
  import { installOffer } from './pwa/offers';
  import { NO_INSTALL, NO_UPDATES, type InstallSource, type UpdateSource } from './pwa/sources';

  interface Props {
    start: nav.Screen;
    play: (setup: Setup) => MatchSession;
    pwa?: { install: InstallSource; updates: UpdateSource };
  }
  let { start, play, pwa = { install: NO_INSTALL, updates: NO_UPDATES } }: Props = $props();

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

  let screen = $state.raw<nav.Screen>(untrack(() => start));
  let session = $state.raw<MatchSession | null>(untrack(() => (start.kind === 'match' ? play(start.setup) : null)));
  let selection = $state.raw(START);

  /** Moves to `to`: a match entered gets a new session, a match left has its session closed. */
  function go(to: nav.Screen): void {
    if (screen.kind === 'match' && to.kind !== 'match') {
      session?.close();
      session = null;
    }
    if (to.kind === 'match' && screen.kind !== 'match') {
      session = play(to.setup);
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
    go(nav.menu(screen, view?.isOver ?? false));
  }

  function act(input: Input): void {
    if (!session || !view) return;
    const step = next(selection, view, input);
    selection = step.selection;
    if (step.command) session.run(step.command);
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
    if (screen.kind !== 'match' || screen.leaving) return;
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
      onstart={() => go(nav.start(screen))}
    />
  {:else if view}
    <MatchScreen {view} {selection} {act} onmenu={toMenu} />
    <LeaveMatch open={screen.leaving} onstay={() => go(nav.stay(screen))} onleave={() => go(nav.leave(screen))} />
  {/if}
</div>
