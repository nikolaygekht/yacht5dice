<script lang="ts">
  // Boundary: the match's end (D-025) — the final total; with two players who won, both totals and by
  // how much (step 012; face to face by name, D-042); on full screen the breakdown, a column a seat,
  // where the dice tray was. The whole card stays beside it (MatchScreen), and "Play again" below it.
  // Who won and by how much is the view's outcome, from the engine's standings; the words are here.
  import type { Totals } from '@yacht/engine';
  import { t, whoName } from '../strings';
  import { rulesConfig } from '../launch';
  import type { MatchView } from './matchView';

  let { view }: { view: MatchView } = $props();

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
  }
</style>
