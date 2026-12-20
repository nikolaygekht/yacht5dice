<script lang="ts">
  // Boundary: a person's total and the upper section's way to the bonus; the threshold and the
  // bonus come from the rules config (GAME-DESIGN §6.1–6.2); their turn or up next (step 012). Face
  // to face, a panel each, named (D-042); otherwise the one person, "You".
  import { t, whoName } from '../strings';
  import type { MatchView } from './matchView';

  let { view, seat }: { view: MatchView; seat: number } = $props();

  const shown = $derived(view.seats[seat]);
  const name = $derived(shown ? whoName(shown.who) : t('player.you'));
  const mine = $derived(shown?.onTurn ?? true);
  const totals = $derived(shown?.totals ?? view.totals);
  const upper = $derived(totals.upper);
  const share = $derived(Math.min(100, Math.round((upper / view.upperThreshold) * 100)));
  const toPlay = $derived(view.faceToFace ? t('player.named.toPlay') : t('player.toPlay'));
  const progress = $derived(
    totals.upperBonus > 0
      ? t('player.upperEarned', { upper, bonus: totals.upperBonus })
      : t('player.upperLeft', { upper, threshold: view.upperThreshold, left: Math.max(0, view.upperThreshold - upper) }),
  );
</script>

<div class="panel" class:off={!mine && !view.isOver}>
  <div class="row">
    <span class="who">
      <span class="name" title={name}>{name}</span>
      {#if !view.isOver}<span class="turn" class:waiting={!mine}>{mine ? toPlay : t('seat.upNext')}</span>{/if}
    </span>
    <span class="total" data-testid={seat === 0 ? 'player-total' : `player-total-${seat}`}>{totals.grand}</span>
  </div>
  <div class="bar" aria-hidden="true"><div class="fill" style:width="{share}%"></div></div>
  <span class="progress">{progress}</span>
</div>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    background: var(--card);
    border: 2.5px solid var(--ink);
    border-radius: 16px;
    box-shadow: 4px 4px 0 var(--accent);
  }

  .panel.off {
    background: transparent;
    border: 2px solid var(--line-strong);
    box-shadow: none;
  }

  .turn.waiting {
    color: var(--muted);
  }

  .panel,
  .who {
    min-width: 0;
  }

  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  /* A long name shrinks and is cut, whole in its title; the total keeps its room (D-042). */
  .who {
    display: flex;
    flex-direction: column;
  }

  .name {
    font-weight: 700;
    font-size: 15px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .turn {
    font-size: 12px;
    font-weight: 700;
    color: var(--accent-dark);
  }

  .total {
    flex: none;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 26px;
    font-variant-numeric: tabular-nums;
  }

  /* A phone (D-039): two lines, as the bot's panel beside it — the name, then the status and the
     total (D-062). */
  @media (max-width: 959.98px) {
    .row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-rows: 28px auto; /* the bot's portrait's height: the totals side by side in line */
      grid-template-areas:
        'name name'
        'turn total';
      column-gap: 8px;
      row-gap: 2px;
    }

    .who {
      display: contents;
    }

    .name {
      grid-area: name;
    }

    .turn {
      grid-area: turn;
    }

    .total {
      grid-area: total;
    }
  }

  .bar {
    height: 6px;
    border-radius: 3px;
    background: var(--line);
    overflow: hidden;
  }

  .fill {
    height: 100%;
    background: var(--ink);
  }

  .progress {
    font-size: 12px;
    color: var(--muted);
  }
</style>
