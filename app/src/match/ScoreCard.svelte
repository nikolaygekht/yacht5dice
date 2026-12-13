<script lang="ts">
  // Boundary: the scorecard by section (P-3) — written scores bold, "+N" in an empty box the roll
  // would score in, a grey 0 where it scores nothing, the chosen box filled; the bonuses and totals
  // as rows of their own (D-025); a column for each seat, the box a bot has just written marked (step
  // 012). The boxes that can be written are in my column — the person to play's, face to face the one
  // of the two whose turn it is (D-042). The confirm is ConfirmScore's.
  import type { Totals } from '@yacht/engine';
  import Portrait from '../portraits/Portrait.svelte';
  import { boxHint, boxName, t, whoName } from '../strings';
  import { rulesConfig } from '../launch';
  import type { BoxView, MatchView, SectionView } from './matchView';
  import { chosenBox, type Input, type Selection } from './selection';

  /** `hints` off (D-051): an open box shows no number until it is chosen. */
  let { view, selection, act, hints = true }: { view: MatchView; selection: Selection; act: (input: Input) => void; hints?: boolean } = $props();

  const rules = $derived(rulesConfig(view.rules));
  const chosen = $derived(chosenBox(view, selection));

  // The chosen box is kept in sight as the keyboard moves through the card (D-026): the card's
  // column scrolls on full screen, the page on a phone.
  let card: HTMLDivElement | undefined = $state();
  $effect(() => {
    const box = chosen?.box;
    if (!box || !card) return;
    card.querySelector(`[data-box="${box}"]`)?.scrollIntoView({ block: 'nearest' });
  });
  const plus = (points: number): string => (points > 0 ? `+${points}` : '—');
  const lastSection = $derived(view.sections[view.sections.length - 1]?.section);

  function cell(b: BoxView): { text: string; kind: string } {
    const state = b.state;
    switch (state.kind) {
      case 'written':
        return { text: String(state.score), kind: 'written' };
      case 'open':
        if (chosen?.box === b.box) return { text: String(state.score), kind: 'chosen' };
        if (!hints) return { text: '', kind: 'zero' };
        return state.score > 0 ? { text: `+${state.score}`, kind: 'gain' } : { text: '0', kind: 'zero' };
      case 'closed':
        return { text: '', kind: 'closed' };
    }
  }

  const sectionName = (s: SectionView): string => t(`section.${s.section}`);
  const fresh = $derived(view.bot?.wrote?.box ?? null);
  const written = (score: number | null | undefined): string => (score === null || score === undefined ? '' : String(score));
</script>

{#snippet sum(kind: string, name: string, value: (totals: Totals) => string, ids: readonly string[] = [])}
  <div class="sum {kind}">
    <span>{name}</span>
    {#each view.seats as seat, i (i)}<span class="value" data-testid={ids[Math.min(i, 1)]}>{value(seat.totals)}</span>{/each}
  </div>
{/snippet}

<div bind:this={card} class="card" class:focused={selection.focus === 'card' && !view.isOver} style:--seats={view.seats.length} role="group" aria-label={t('card.title')}>
  <div class="head">
    <span class="title">
      <button type="button" class="back phone-only" aria-label={t('card.back')} hidden={view.isOver} onclick={() => act({ kind: 'showDice' })}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg>
      </button>
      {t('card.title')}
    </span>
    {#each view.seats as seat, i (i)}
      {#if seat.who.kind === 'bot'}
        <span class="col other-col"><Portrait who={seat.who.id} size={20} />{whoName(seat.who, 'short')}</span>
      {:else}
        <span class="col" class:mine={view.faceToFace && i === view.me && !view.isOver}>{whoName(seat.who)}</span>
      {/if}
    {/each}
  </div>

  {#each view.sections as section (section.section)}
    <div class="section">
      <span>{sectionName(section)}</span>
      {#if section.section === 'upper'}
        <span>{t('section.upperHint', { points: rules.upperBonus.points, threshold: rules.upperBonus.threshold })}</span>
      {/if}
    </div>

    {#each section.boxes as b (b.box)}
      {@const c = cell(b)}
      <button
        type="button"
        class="row"
        data-box={b.box}
        class:chosen-row={c.kind === 'chosen'}
        aria-pressed={c.kind === 'chosen'}
        disabled={b.state.kind !== 'open' || view.isOver}
        onclick={() => act({ kind: 'tapBox', box: b.box })}
      >
        <span class="name">
          <span class="box-name">{boxName(b.box)}</span>
          <span class="box-hint">{boxHint(b.box, rules)}</span>
        </span>
        {#each b.bySeat as score, i (i)}{#if i === view.me}<span class="value {c.kind}" data-seat={i}>{c.text}</span
            >{:else}<span class="value other" data-seat={i} class:fresh={fresh === b.box && view.bot?.seat === i}
              >{written(score)}</span
            >{/if}{/each}
      </button>
    {/each}

    {#if section.section === 'upper'}
      {@render sum('part', t('card.upperBonus'), (x) => plus(x.upperBonus))}
      {@render sum('', t('card.upperTotal'), (x) => String(x.upperTotal))}
    {/if}
    {#if section.section === lastSection}
      {@render sum('part', t('card.yachtBonus'), (x) => plus(x.yachtBonus))}
      {#if rules.colorYachtBonus !== null}
        {@render sum('part', t('card.colorYachtBonus'), (x) => plus(x.colorYachtBonus))}
      {/if}
      {@render sum('', t('card.lowerTotal'), (x) => String(x.lowerTotal))}
      {@render sum('grand', t('card.grandTotal'), (x) => String(x.grand), ['grand-total', 'opponent-grand-total'])}
    {/if}
  {/each}
</div>


<style>
  .card {
    display: flex;
    flex-direction: column;
    background: var(--card);
    border: 2px solid var(--ink);
    border-radius: 16px;
    overflow: hidden;
  }

  .card.focused {
    box-shadow: 4px 4px 0 var(--accent);
  }

  .head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) repeat(var(--seats, 1), 64px);
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 8px 0 12px;
    background: var(--ink);
    color: var(--card);
    font-size: 13px;
    font-weight: 700;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .back {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    border: 2px solid var(--card);
    background: transparent;
    cursor: pointer;
  }

  .back[hidden] {
    display: none;
  }

  .back svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .col {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: center;
  }

  .other-col {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
  }

  .other {
    font-weight: 700;
  }

  .col.mine {
    color: var(--hold);
  }

  .fresh {
    background: var(--hold);
    box-shadow: 0 0 0 2px var(--accent-dark);
  }

  .section {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 9px 12px 4px;
    border-top: 1px solid var(--line);
    background: var(--paper);
    font-size: 11px;
    color: var(--muted);
  }

  .section span:first-child {
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
  }

  .row,
  .sum {
    display: grid;
    grid-template-columns: minmax(0, 1fr) repeat(var(--seats, 1), 64px);
    align-items: center;
    width: 100%;
    min-height: 40px;
    margin: 0;
    padding: 4px 8px 4px 12px;
    border: none;
    border-top: 1px solid var(--line);
    background: transparent;
    text-align: left;
  }

  .row {
    cursor: pointer;
    /* Room for the confirm kept in reach below the card on a phone. */
    scroll-margin: 12px 0 96px;
  }

  .row:disabled {
    cursor: default;
    color: var(--ink);
  }

  .chosen-row {
    background: var(--chosen-row);
  }

  .name {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .box-name {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.2;
  }

  .box-hint {
    font-size: 11px;
    line-height: 1.2;
    color: var(--muted);
  }

  .value {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 26px;
    margin: 0 6px;
    border-radius: 7px;
    font-size: 14px;
    font-variant-numeric: tabular-nums;
  }

  .written {
    font-weight: 700;
  }

  .gain {
    border: 2px dashed var(--accent);
    color: var(--accent-dark);
    font-weight: 700;
  }

  .zero {
    border: 2px dashed var(--line-strong);
    color: var(--muted);
  }

  .chosen {
    background: var(--accent-dark);
    border: 2px solid var(--accent-dark);
    color: #fff;
    font-weight: 700;
  }

  .sum {
    background: var(--sum);
    font-size: 14px;
    font-weight: 700;
  }

  .sum .value {
    font-size: 15px;
    font-weight: 700;
  }

  .sum.part {
    background: transparent;
    font-weight: 600;
  }

  .sum.part .value {
    color: var(--muted);
  }

  .sum.grand {
    min-height: 48px;
    background: var(--ink);
    color: var(--card);
  }

  /* Full screen: Color's 17 boxes and the totals fit 900 px without scrolling. */
  @media (min-width: 960px) {
    .head,
    .row,
    .sum {
      grid-template-columns: minmax(0, 1fr) repeat(var(--seats, 1), 72px);
    }

    .head {
      min-height: 36px;
    }

    .section {
      padding: 5px 14px 2px;
    }

    .row,
    .sum {
      min-height: 27px;
      padding: 1px 8px 1px 14px;
    }

    .row {
      scroll-margin: 8px 0;
    }

    .name {
      flex-direction: row;
      align-items: baseline;
      gap: 8px;
      white-space: nowrap;
      overflow: hidden;
    }

    .box-hint {
      font-size: 12px;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .value {
      height: 22px;
    }

    .sum.grand {
      min-height: 34px;
    }
  }
</style>
