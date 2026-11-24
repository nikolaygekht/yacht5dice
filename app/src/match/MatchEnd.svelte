<script lang="ts">
  // Boundary: the match's end (D-025) — the final total; on full screen its breakdown, where the
  // dice tray was. The whole card stays beside it (MatchScreen), and "Play again" below it.
  import { t } from '../strings';
  import { rulesConfig } from '../launch';
  import type { MatchView } from './matchView';

  let { view }: { view: MatchView } = $props();

  const totals = $derived(view.totals);
  const plus = (points: number): string => (points > 0 ? `+${points}` : '—');
  const parts = $derived([
    [t('end.upper'), String(totals.upper)],
    [t('card.upperBonus'), plus(totals.upperBonus)],
    [t('end.lower'), String(totals.lower)],
    [t('card.yachtBonus'), plus(totals.yachtBonus)],
    ...(rulesConfig(view.rules).colorYachtBonus !== null ? [[t('card.colorYachtBonus'), plus(totals.colorYachtBonus)]] : []),
  ]);
</script>

<div class="end">
  <div class="result">
    <span class="label">{t('end.yourTotal')}</span>
    <span class="total" data-testid="final-total">{totals.grand}</span>
    <span class="sub">{totals.upperBonus > 0 ? t('end.bonus') : t('end.noBonus')}</span>
  </div>

  <div class="breakdown desk-only">
    <div class="line head"><span>{t('end.breakdown')}</span><span>{t('player.you')}</span></div>
    {#each parts as [name, value] (name)}
      <div class="line"><span>{name}</span><span class="value">{value}</span></div>
    {/each}
    <div class="line grand"><span>{t('card.grandTotal')}</span><span class="value">{totals.grand}</span></div>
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
    grid-template-columns: minmax(0, 1fr) 88px;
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

  .line.head span:last-child {
    text-align: center;
  }

  .grand {
    min-height: 44px;
    background: var(--ink);
    color: var(--card);
  }

  @media (min-width: 900px) {
    .end {
      flex-grow: 1;
      justify-content: center;
      padding: 28px;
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
      font-size: 84px;
    }

    .breakdown {
      width: 100%;
      max-width: 460px;
      align-self: center;
    }
  }
</style>
