<script lang="ts">
  // Boundary: holds the screen's state — the session's view and the selection — and routes every
  // key and tap through the selection (selection.ts) to the session; reads the view again whenever
  // the session says it changed, a bot's turn included (step 012). The keys of D-026 are taken
  // from the whole window, and their default is prevented: Space and Enter act on the selection,
  // never also click the focused button. Tab stays the browser's.
  import { version } from '@yacht/engine';
  import { t } from './strings';
  import type { MatchSession } from './match/MatchSession';
  import MatchScreen from './match/MatchScreen.svelte';
  import { START, next, type Input, type Key } from './match/selection';

  let { session }: { session: MatchSession } = $props();

  let changes = $state(0);
  $effect(() => session.subscribe(() => (changes += 1)));
  const view = $derived.by(() => {
    void changes; // read the session again after every change it told of
    return session.view;
  });
  let selection = $state.raw(START);

  function act(input: Input): void {
    const step = next(selection, view, input);
    selection = step.selection;
    if (step.command) session.run(step.command);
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

  function onkeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = KEYS[event.key];
    if (!key) return;
    event.preventDefault();
    act({ kind: 'key', key });
  }
</script>

<svelte:window {onkeydown} />

<svelte:head>
  <title>{t('app.title')}</title>
</svelte:head>

<div data-engine-version={version()}>
  <MatchScreen {view} {selection} {act} />
</div>
