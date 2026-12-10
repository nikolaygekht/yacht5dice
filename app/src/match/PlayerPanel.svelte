<script lang="ts">
  // Boundary: the person's total and the upper section's way to the bonus; the threshold and the
  // bonus come from the rules config (GAME-DESIGN §6.1–6.2); their turn or up next (step 012).
  import { t } from '../strings';
  import type { MatchView } from './matchView';

  let { view }: { view: MatchView } = $props();

  const mine = $derived(view.seats[0]?.onTurn ?? true);
  const upper = $derived(view.totals.upper);
  const share = $derived(Math.min(100, Math.round((upper / view.upperThreshold) * 100)));
  const progress = $derived(
    view.totals.upperBonus > 0
      ? t('player.upperEarned', { upper, bonus: view.totals.upperBonus })
      : t('player.upperLeft', { upper, threshold: view.upperThreshold, left: Math.max(0, view.upperThreshold - upper) }),
  );
</script>

<div class="panel" class:off={!mine && !view.isOver}>
  <div class="row">
    <span class="who">
      <span class="name">{t('player.you')}</span>
      {#if !view.isOver}<span class="turn" class:waiting={!mine}>{mine ? t('player.toPlay') : t('seat.upNext')}</span>{/if}
    </span>
    <span class="total" data-testid="player-total">{view.totals.grand}</span>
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

  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .who {
    display: flex;
    flex-direction: column;
  }

  .name {
    font-weight: 700;
    font-size: 15px;
  }

  .turn {
    font-size: 12px;
    font-weight: 700;
    color: var(--accent-dark);
  }

  .total {
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 26px;
    font-variant-numeric: tabular-nums;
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
