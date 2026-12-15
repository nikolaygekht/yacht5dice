<script lang="ts">
  // Boundary: the match's layout. Full screen — the players, the tray, the card side by side; a
  // phone — the tray or the card, as the selection's focus says (P-1, D-023), and the tray while a
  // bot's turn is shown (step 012); at the end, the result with the whole card (D-025). Menu in the
  // header, and beside Play again at the end (D-041). While the dice are in the air the result is
  // withheld (D-059): the tray, the card and the hints show `withheld(view)`. The breakpoint is CSS
  // (app.css). Renders the view, forwards input.
  import { boxName, modeName, opponentName, t, whoName } from '../strings';
  import BotTurn from './BotTurn.svelte';
  import { withheld } from './landing';
  import type { MatchView } from './matchView';
  import type { RollMotion } from './rollMotion';
  import type { Input, Selection } from './selection';
  import ConfirmScore from './ConfirmScore.svelte';
  import DiceTray from './DiceTray.svelte';
  import MatchEnd from './MatchEnd.svelte';
  import type { NewBest } from '../save/highScores';
  import { DEFAULT_SETTINGS, type Settings } from '../settings/settings';
  import OpponentPanel from './OpponentPanel.svelte';
  import PlayerPanel from './PlayerPanel.svelte';
  import ScoreCard from './ScoreCard.svelte';
  import ScoreHints from './ScoreHints.svelte';

  interface Props {
    view: MatchView;
    selection: Selection;
    act: (input: Input) => void;
    onmenu: () => void;
    best?: NewBest | null;
    /** The hints and the key line, as set (D-051). */
    settings?: Settings;
    /** The person's last roll as it moves (D-059). */
    roll?: RollMotion | null;
    /** Its dice still in the air: the result withheld. */
    landing?: boolean;
  }
  let { view, selection, act, onmenu, best = null, settings = DEFAULT_SETTINGS, roll = null, landing = false }: Props = $props();
  const shown = $derived(landing ? withheld(view) : view);

  const modeLine = $derived(
    t('match.modeLine', { mode: modeName(view.mode), rules: t(`rules.${view.rules}`) }) + (view.faceToFace ? ` · ${t('match.faceToFace')}` : ''),
  );
  /** Face to face, before the first roll of the match: who the draw put first (D-042). */
  const firstMove = $derived(
    view.faceToFace && view.round === 1 && view.me === 0 && view.rollsUsed === 0 && !view.isOver && view.seats[0]
      ? t('match.firstMove', { name: whoName(view.seats[0].who) })
      : null,
  );
  /** Over, and no bot's last write still on screen. */
  const ended = $derived(view.isOver && view.bot === null);
  const pane = $derived(ended ? 'end' : view.bot ? 'dice' : selection.focus);
  /** Every seat but mine that has written: its last turn, as a bot's has been since 012. */
  const others = $derived(view.seats.map((seat, i) => ({ seat, i })).filter(({ seat, i }) => i !== view.me && seat.last));
  const keys = $derived(
    ended ? t('end.keys') : view.bot ? t('bot.keys', { name: opponentName(view.bot.opponent, 'short') }) : t('match.keys'),
  );
</script>

<main class="match" data-pane={pane}>
  <header class="top">
    <button type="button" class="menu" onclick={onmenu} aria-label={t('match.menu')}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      <span class="desk-only">{t('match.menu')}</span>
    </button>
    <div class="heading">
      <h1>{ended ? t('end.title') : t('match.turn', { round: view.round, rounds: view.rounds })}</h1>
      <span class="mode">{modeLine}</span>
    </div>
    {#if settings.keys}<span class="keys desk-only">{keys}</span>{/if}
  </header>

  <div class="layout">
    <aside class="side">
      <div class="panels" class:two={view.seats.length > 1}>
        {#each view.seats as seat, i (i)}
          {#if seat.who.kind === 'bot'}
            <OpponentPanel {seat} threshold={view.upperThreshold} over={ended} />
          {:else}
            <PlayerPanel {view} seat={i} />
          {/if}
        {/each}
      </div>
      {#each others as { seat, i } (i)}
        {#if seat.last}
          <span class="last">{t('seat.last', { name: whoName(seat.who, 'short'), score: seat.last.score, box: boxName(seat.last.box) })}</span>
        {/if}
      {/each}
      {#if firstMove}<p class="first-move">{firstMove}</p>{/if}
    </aside>

    <section class="main">
      {#if ended}
        <MatchEnd {view} {best} />
      {:else if view.bot}
        <BotTurn bot={view.bot} colored={view.rules === 'color'} debug={view.debug} {act} />
      {:else}
        <DiceTray view={shown} {selection} {act} {roll} {landing} />
        {#if settings.bestHints && !landing}<ScoreHints view={shown} {act} />{/if}
      {/if}
    </section>

    <section class="card-pane">
      <ScoreCard view={shown} {selection} {act} hints={settings.boxHints} />
    </section>

    <div class="below">
      {#if view.bot}
        <!-- the skip is the bot's turn's own -->
      {:else if ended}
        <div class="end-buttons">
          <button type="button" class="to-menu" onclick={onmenu}>{t('match.menu')}</button>
          <button type="button" class="again" onclick={() => act({ kind: 'again' })}>
            <span class="again-label">{t('end.again')}</span>
            <span class="again-sub">{modeLine}</span>
          </button>
        </div>
      {:else}
        <!-- on full screen the tray's one button confirms (D-049) -->
        <div class="phone-only"><ConfirmScore view={shown} {selection} {act} /></div>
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
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .panels {
    display: grid;
    gap: 10px;
  }

  .first-move {
    margin: 0;
    padding: 10px 14px;
    border: 2px dashed var(--accent);
    border-radius: 14px;
    background: var(--chosen-row);
    font-size: 14px;
    line-height: 1.4;
  }

  .last {
    padding-left: 4px;
    font-size: 13px;
    color: var(--muted);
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

  .menu {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-width: 44px;
    min-height: 44px;
    padding: 0 10px;
    border: 2px solid var(--ink);
    border-radius: 12px;
    background: var(--card);
    font-weight: 600;
    cursor: pointer;
  }

  .menu svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }

  .end-buttons {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: 12px;
  }

  .to-menu {
    min-height: 60px;
    border: 2px solid var(--ink);
    border-radius: 16px;
    background: var(--card);
    font-weight: 700;
    font-size: 16px;
    cursor: pointer;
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
     end the result, the card, the button. A wider window keeps a phone's column, centred (D-039). */
  @media (max-width: 959.98px) {
    .match {
      max-width: 560px;
    }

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

    .panels.two {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  /* Full screen: three columns, the card always beside the dice. At 1440 they are 290, 592 and
     470; narrower, the side and the card shrink to their floors and the middle with them (D-039). */
  @media (min-width: 960px) {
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
      grid-template-columns: minmax(210px, 290fr) minmax(0, 592fr) minmax(350px, 470fr);
      /* A window too low for the middle column (D-049): its row grows to it and the page scrolls,
         rather than the tray spilling over the button below it. */
      grid-template-rows: minmax(min-content, 1fr) auto;
      grid-template-areas:
        'side main card'
        'side below card';
    }

    /* Sized by the rows, never by its own content: it reaches the bottom and scrolls inside. */
    .card-pane {
      min-height: 0;
      overflow-y: auto;
      contain: size;
    }

    .main {
      min-height: 0;
      container-type: inline-size;
    }
  }
</style>
