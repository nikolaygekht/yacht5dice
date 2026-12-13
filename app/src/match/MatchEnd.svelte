<script lang="ts">
  // Boundary: the match's end (D-025) — the final total; with two players who won, both totals and by
  // how much (step 012; face to face by name, D-042); on full screen the breakdown, a column a seat,
  // where the dice tray was. The whole card stays beside it (MatchScreen), and "Play again" below it.
  // Who won and by how much is the view's outcome, from the engine's standings; the words are here.
  // A new high score is marked under the result, with the best it replaced (D-048).
  import type { Totals } from '@yacht/engine';
  import type { NewBest } from '../save/highScores';
  import { newBestLine, t, whoName } from '../strings';
  import { rulesConfig } from '../launch';
  import type { MatchView } from './matchView';

  let { view, best = null }: { view: MatchView; best?: NewBest | null } = $props();

  const first = $derived(view.seats[0]);
  const second = $derived(view.seats[1]);
  const totals = $derived(first?.totals ?? view.totals);
  const outcome = $derived(view.outcome);
  const margin = $derived(outcome.kind === 'win' ? outcome.margin : 0);
  const winner = $derived(outcome.kind === 'win' ? view.seats[outcome.seat] : null);
  const verdict = $derived(
    !winner
      ? t('end.draw')
      : winner.who.kind === 'person' && winner.who.name === undefined
        ? t('end.youWin')
        : t('end.theyWin', { name: whoName(winner.who, 'short') }),
  );
  const by = $derived(margin === 1 ? t('end.byOne') : t('end.by', { points: margin }));
  const plus = (points: number): string => (points > 0 ? `+${points}` : '—');
  const parts = $derived<[string, (x: Totals) => string][]>([
    [t('end.upper'), (x) => String(x.upper)],
    [t('card.upperBonus'), (x) => plus(x.upperBonus)],
    [t('end.lower'), (x) => String(x.lower)],
    [t('card.yachtBonus'), (x) => plus(x.yachtBonus)],
    ...(rulesConfig(view.rules).colorYachtBonus !== null ? [[t('card.colorYachtBonus'), (x: Totals) => plus(x.colorYachtBonus)] as [string, (x: Totals) => string]] : []),
    [t('card.grandTotal'), (x) => String(x.grand)],
  ]);
</script>

<div class="end" style:--seats={view.seats.length}>
  {#if second}
    <div class="result">
      <span class="label">{verdict}</span>
      <span class="total versus">
        <span data-testid="final-total">{totals.grand}</span> : <span data-testid="opponent-final-total">{second.totals.grand}</span>
      </span>
      {#if margin !== 0}<span class="sub">{by}</span>{/if}
    </div>
  {:else}
    <div class="result">
      <span class="label">{t('end.yourTotal')}</span>
      <span class="total" data-testid="final-total">{totals.grand}</span>
      <span class="sub">{totals.upperBonus > 0 ? t('end.bonus') : t('end.noBonus')}</span>
    </div>
  {/if}

  {#if best}
    <div class="best" role="status">
      <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></svg>
      <span class="best-text">
        <b>{t('newBest.title')}</b>
        <span>{newBestLine(best)}</span>
      </span>
    </div>
  {/if}

  <div class="breakdown desk-only">
    <div class="line head">
      <span>{t('end.breakdown')}</span>
      {#each view.seats as seat, s (s)}<span class="who">{whoName(seat.who, 'short')}</span>{/each}
    </div>
    {#each parts as [name, value], i (name)}
      <div class="line" class:grand={i === parts.length - 1}>
        <span>{name}</span>
        {#each view.seats as seat, s (s)}<span class="value">{value(seat.totals)}</span>{/each}
      </div>
    {/each}
  </div>
</div>

<style>
  .end {
    display: flex;
    flex-direction: column;
    gap: 22px;
  }

  .result {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 22px 16px 20px;
    background: var(--card);
    border: 2.5px solid var(--ink);
    border-radius: 18px;
    box-shadow: 4px 4px 0 var(--accent);
  }

  .label {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .total {
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 60px;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }

  .sub {
    font-size: 13px;
    color: var(--muted);
  }

  .best {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--ink);
    color: var(--card);
  }

  .best svg {
    flex: none;
    fill: none;
    stroke: var(--accent);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .best-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 13px;
    color: var(--tray-text);
  }

  .best-text b {
    font-family: var(--font-head);
    font-size: 16px;
    color: var(--card);
  }

  /* Full screen: the sketch's orange mark (UI.md §2.2, 4b). */
  @media (min-width: 960px) {
    .best {
      border: 2px solid var(--ink-deep);
      background: var(--accent);
      color: var(--ink);
      box-shadow: 4px 4px 0 var(--ink-deep);
    }

    .best svg {
      stroke: var(--ink);
    }

    .best-text {
      font-weight: 600;
      color: var(--ink);
    }

    .best-text b {
      font-size: 17px;
      color: var(--ink);
    }
  }

  .breakdown {
    display: flex;
    flex-direction: column;
    background: var(--card);
    border: 2px solid var(--ink-deep);
    border-radius: 16px;
    overflow: hidden;
  }

  .line {
    display: grid;
    grid-template-columns: minmax(0, 1fr) repeat(var(--seats, 1), 88px);
    align-items: center;
    min-height: 36px;
    padding: 0 6px 0 14px;
    border-top: 1px solid var(--line);
    font-size: 14px;
    font-weight: 600;
  }

  .line.head {
    border-top: none;
    background: var(--paper);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .value {
    text-align: center;
    font-size: 15px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .line.head span:not(:first-child) {
    text-align: center;
  }

  .who {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .versus {
    font-size: 44px;
  }

  .grand {
    min-height: 44px;
    background: var(--ink);
    color: var(--card);
  }

  @media (min-width: 960px) {
    /* The tray become the result scales with the middle column as the tray does (D-039). */
    .end {
      flex-grow: 1;
      justify-content: center;
      padding: min(28px, 100cqi * 28 / 592);
      background: var(--tray);
      border-radius: 26px;
    }

    .result {
      background: transparent;
      border: none;
      box-shadow: none;
      color: var(--paper);
    }

    .label,
    .sub {
      color: var(--tray-text);
    }

    .total {
      font-size: min(84px, 100cqi * 84 / 592);
    }

    .total.versus {
      font-size: min(64px, 100cqi * 64 / 592);
    }

    .breakdown {
      width: 100%;
      max-width: 460px;
      align-self: center;
    }

    .line {
      grid-template-columns: minmax(0, 1fr) repeat(var(--seats, 1), clamp(64px, 100cqi * 88 / 592, 88px));
    }

    /* A low window (960×655, D-039): the lines and gaps give way, so the new-best mark (D-048) does not
       push the Grand total under the buttons; at 900 high they are the sketch's. */
    .end {
      gap: clamp(12px, 3vh, 22px);
    }

    .line {
      min-height: clamp(28px, 4.4vh, 36px);
    }

    .grand {
      min-height: clamp(34px, 5.4vh, 44px);
    }
  }
</style>
