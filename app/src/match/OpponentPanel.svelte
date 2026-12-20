<script lang="ts">
  // Boundary: a bot's panel (D-028, D-035) — its portrait, its name, its total and the upper
  // section's way to the bonus, whether it is playing or up next. It says nothing.
  import Portrait from '../portraits/Portrait.svelte';
  import { opponentName, t } from '../strings';
  import type { SeatView } from './matchView';

  let { seat, threshold, over }: { seat: SeatView; threshold: number; over: boolean } = $props();

  const id = $derived(seat.who.kind === 'bot' ? seat.who.id : null);
  const upper = $derived(seat.totals.upper);
  const share = $derived(Math.min(100, Math.round((upper / threshold) * 100)));
  const progress = $derived(
    seat.totals.upperBonus > 0
      ? t('player.upperEarned', { upper, bonus: seat.totals.upperBonus })
      : t('player.upperLeft', { upper, threshold, left: Math.max(0, threshold - upper) }),
  );
</script>

{#if id}
  <div class="panel" class:on={seat.onTurn && !over}>
    <div class="row">
      <span class="who">
        <span class="pic desk-only"><Portrait who={id} size={52} /></span>
        <span class="pic phone-only"><Portrait who={id} size={28} /></span>
        <span class="names">
          <span class="name desk-only">{opponentName(id)}</span>
          <span class="name phone-only" title={opponentName(id)}>{opponentName(id, 'short')}</span>
          {#if !over}<span class="turn">{seat.onTurn ? t('seat.playing') : t('seat.upNext')}</span>{/if}
        </span>
      </span>
      <span class="total" data-testid="opponent-total">{seat.totals.grand}</span>
    </div>
    <div class="bar" aria-hidden="true"><div class="fill" style:width="{share}%"></div></div>
    <span class="progress">{progress}</span>
  </div>
{/if}

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    border: 2px solid var(--line-strong);
    border-radius: 16px;
  }

  .panel.on {
    background: var(--card);
    border: 2.5px solid var(--ink);
    box-shadow: 4px 4px 0 var(--accent);
  }

  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  .who {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .names {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .name {
    font-weight: 700;
    font-size: 15px;
  }

  .turn {
    font-size: 12px;
    font-weight: 700;
    color: var(--muted);
  }

  .on .turn {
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
    background: var(--muted);
  }

  .progress {
    font-size: 12px;
    color: var(--muted);
  }

  /* A phone (D-039): two lines, so the name has the panel's whole width — the portrait and the name,
     then the status and the total; a name still too long is cut, whole in its title (D-062). */
  @media (max-width: 959.98px) {
    .row {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-rows: 28px auto; /* the portrait's height, as the person's panel beside it */
      grid-template-areas:
        'pic name name'
        'turn turn total';
      column-gap: 8px;
      row-gap: 2px;
    }

    .who,
    .names {
      display: contents;
    }

    .pic {
      grid-area: pic;
    }

    .name {
      grid-area: name;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .turn {
      grid-area: turn;
    }

    .total {
      grid-area: total;
    }
  }

  @media (min-width: 960px) {
    .panel {
      padding: 16px;
      border-radius: 18px;
    }

    .name {
      font-size: 16px;
    }

    .total {
      font-size: 30px;
    }
  }
</style>
