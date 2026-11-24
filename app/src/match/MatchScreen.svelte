<script lang="ts">
  // Boundary: the match's layout. Full screen — the player, the tray, the card side by side; a
  // phone — the tray or the card, as the selection's focus says (P-1, D-023); at the end, the result
  // with the whole card (D-025). The breakpoint is CSS (app.css). Renders the view, forwards input.
  import { t } from '../strings';
  import type { MatchView } from './matchView';
  import type { Input, Selection } from './selection';
  import ConfirmScore from './ConfirmScore.svelte';
  import DiceTray from './DiceTray.svelte';
  import MatchEnd from './MatchEnd.svelte';
  import PlayerPanel from './PlayerPanel.svelte';
  import ScoreCard from './ScoreCard.svelte';
  import ScoreHints from './ScoreHints.svelte';

  let { view, selection, act }: { view: MatchView; selection: Selection; act: (input: Input) => void } = $props();

  const modeLine = $derived(t('match.modeLine', { mode: t('mode.freeGame'), rules: t(`rules.${view.rules}`) }));
</script>

<main class="match" data-pane={view.isOver ? 'end' : selection.focus}>
  <header class="top">
    <div class="heading">
      <h1>{view.isOver ? t('end.title') : t('match.turn', { round: view.round, rounds: view.rounds })}</h1>
      <span class="mode">{modeLine}</span>
    </div>
    <span class="keys desk-only">{view.isOver ? t('end.keys') : t('match.keys')}</span>
  </header>

  <div class="layout">
    <aside class="side">
      <PlayerPanel {view} />
    </aside>

    <section class="main">
      {#if view.isOver}
        <MatchEnd {view} />
      {:else}
        <DiceTray {view} {selection} {act} />
        <ScoreHints {view} {act} />
      {/if}
    </section>

    <section class="card-pane">
      <ScoreCard {view} {selection} {act} />
    </section>

    <div class="below">
      {#if view.isOver}
        <button type="button" class="again" onclick={() => act({ kind: 'again' })}>
          <span class="again-label">{t('end.again')}</span>
          <span class="again-sub">{modeLine}</span>
        </button>
      {:else}
        <ConfirmScore {view} {selection} {act} />
      {/if}
    </div>
  </div>
</main>

<style>
  .match {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-height: 100dvh;
    padding: 16px 16px 20px;
    max-width: 1440px;
    margin: 0 auto;
  }

  .top {
    display: flex;
    align-items: center;
    gap: 16px;
    min-height: 44px;
  }

  .heading {
    display: flex;
    flex-direction: column;
  }

  h1 {
    margin: 0;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 18px;
  }

  .mode {
    font-size: 12px;
    color: var(--muted);
  }

  .keys {
    margin-left: auto;
    font-size: 13px;
    color: var(--muted);
  }

  .layout {
    flex-grow: 1;
    display: grid;
    gap: 14px;
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'side' 'main' 'card' 'below';
    align-content: start;
  }

  .side {
    grid-area: side;
  }

  .main {
    grid-area: main;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .card-pane {
    grid-area: card;
    min-width: 0;
  }

  .below {
    grid-area: below;
  }

  .again {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    width: 100%;
    min-height: 60px;
    border-radius: 16px;
    border: 2px solid var(--ink-deep);
    background: var(--accent);
    color: var(--ink);
    box-shadow: 4px 4px 0 var(--ink-deep);
    cursor: pointer;
  }

  .again-label {
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 17px;
  }

  .again-sub {
    font-size: 12px;
    font-weight: 600;
  }

  /* A phone: one pane at a time while playing, the confirm kept in reach under the card; at the
     end the result, the card, the button. */
  @media (max-width: 899.98px) {
    .match[data-pane='card'] .below {
      position: sticky;
      bottom: 12px;
    }

    .match[data-pane='dice'] .card-pane,
    .match[data-pane='dice'] .below,
    .match[data-pane='card'] .side,
    .match[data-pane='card'] .main,
    .match[data-pane='end'] .side {
      display: none;
    }
  }

  /* Full screen: three columns, the card always beside the dice. */
  @media (min-width: 900px) {
    .match {
      height: 100dvh;
      padding: 20px 24px 24px;
      gap: 18px;
    }

    h1 {
      font-size: 22px;
    }

    .layout {
      min-height: 0;
      gap: 20px;
      grid-template-columns: 290px minmax(0, 1fr) 470px;
      grid-template-rows: minmax(0, 1fr) auto;
      grid-template-areas:
        'side main card'
        'side below card';
    }

    .card-pane {
      min-height: 0;
      overflow-y: auto;
    }

    .main {
      min-height: 0;
    }
  }
</style>
