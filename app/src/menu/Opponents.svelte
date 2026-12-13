<script lang="ts">
  // Boundary (view): the opponents (D-050, UI.md 1g, 1f) — the one shown: portrait, name, role, tiers
  // in Classic and in Color, how they play, your record against them (Battle and Duplicate × Classic
  // and Color: won–lost[–drawn] and your best, or none yet), Battle → and Duplicate → to a new game
  // against them; the seven to choose from. A phone: the card above the seven; full screen: the seven
  // on the left, the card on the right.
  import { OPPONENTS, type OpponentId } from '../match/lineUp';
  import Portrait from '../portraits/Portrait.svelte';
  import type { Results, ResultRow } from '../save/results';
  import { modeName, opponentName, roleOf, t, tierName } from '../strings';
  import { tierOf } from './opponents';

  interface Props {
    shown: OpponentId;
    results: Results;
    onshow: (id: OpponentId) => void;
    onback: () => void;
    onplay: (mode: 'battle' | 'duplicate') => void;
  }
  let { shown, results, onshow, onback, onplay }: Props = $props();

  const MODES = ['battle', 'duplicate'] as const;
  const RULES = ['classic', 'color'] as const;

  const record = $derived(results[shown] ?? {});
  function cell(mode: (typeof MODES)[number], rules: (typeof RULES)[number]) {
    const r = record[`${mode}.${rules}` as ResultRow];
    if (!r) return null;
    return r.drawn > 0
      ? { score: `${r.won}–${r.lost}–${r.drawn}`, sub: t('opponents.wonLostDrawn', { best: r.best }) }
      : { score: `${r.won}–${r.lost}`, sub: t('opponents.wonLost', { best: r.best }) };
  }
  const tiers = (id: OpponentId) => RULES.map((rules) => ({ rules, line: t('tier.of', { rules: t(`rules.${rules}`), tier: tierName(tierOf(id, rules)) }) }));
</script>

<main class="opponents">
  <header class="top">
    <button type="button" class="back" onclick={onback} aria-label={t('match.menu')}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      <span class="desk-only">{t('match.menu')}</span>
    </button>
    <h1>{t('opponents.title')}</h1>
  </header>

  <section class="card" aria-label={opponentName(shown)} data-shown={shown}>
    <div class="who">
      <span class="phone-only"><Portrait who={shown} size={80} shape="square" /></span>
      <span class="desk-only"><Portrait who={shown} size={140} shape="square" /></span>
      <div class="named">
        <h2>{opponentName(shown)}</h2>
        <p class="role">{roleOf(shown)}</p>
        <span class="chips">
          {#each RULES as rules (rules)}
            <span class="chip" data-tier={tierOf(shown, rules)}>{t(`rules.${rules}`)} · {tierName(tierOf(shown, rules))}</span>
          {/each}
        </span>
      </div>
    </div>

    <div class="block">
      <h3>{t('opponents.how')}</h3>
      <p class="how">{t(`how.${shown}`)}</p>
    </div>

    <div class="block">
      <h3>{t('opponents.record')}</h3>
      <div class="record">
        <span></span>
        {#each RULES as rules (rules)}<span class="col">{t(`rules.${rules}`)}</span>{/each}
        {#each MODES as mode (mode)}
          <span class="mode">{modeName(mode)}</span>
          {#each RULES as rules (rules)}
            {@const c = cell(mode, rules)}
            <span class="cell" class:none={c === null} data-row={`${mode}.${rules}`}>
              {#if c}<b>{c.score}</b><span>{c.sub}</span>{:else}<b>—</b><span>{t('opponents.none')}</span>{/if}
            </span>
          {/each}
        {/each}
      </div>
    </div>

    <div class="play">
      <button type="button" class="battle" onclick={() => onplay('battle')}>{t('opponents.battle')}</button>
      <button type="button" class="duplicate" onclick={() => onplay('duplicate')}>{t('opponents.duplicate')}</button>
    </div>
  </section>

  <div class="seven">
    {#each OPPONENTS as id (id)}
      <button type="button" class="pick" aria-pressed={id === shown} aria-label={opponentName(id)} onclick={() => onshow(id)}>
        <span class="phone-only"><Portrait who={id} size={40} /></span>
        <span class="desk-only"><Portrait who={id} size={52} /></span>
        <span class="phone-only short">{opponentName(id, 'short')}</span>
        <span class="desk-only pick-text">
          <span class="pick-name">{opponentName(id)}</span>
          {#each tiers(id) as tier (tier.rules)}<span class="pick-tier">{tier.line}</span>{/each}
        </span>
      </button>
    {/each}
  </div>
</main>

<style>
  .opponents {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 560px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: 20px 16px 20px;
  }

  .top {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 48px;
  }

  .back {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-width: 44px;
    height: 44px;
    border-radius: 12px;
    border: 2px solid var(--ink);
    background: var(--card);
    color: var(--ink);
    font-weight: 600;
    cursor: pointer;
  }

  .back svg {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  h1 {
    margin: 0;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 22px;
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    background: var(--card);
    border: 2px solid var(--ink);
    border-radius: 20px;
    box-shadow: 4px 4px 0 var(--ink);
  }

  .who {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .named {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  h2 {
    margin: 0;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 18px;
    line-height: 1.15;
  }

  .role {
    margin: 0;
    font-size: 13px;
    line-height: 1.35;
    color: var(--muted);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .chip {
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--sum);
    font-size: 12px;
    font-weight: 700;
  }

  .chip[data-tier='strong'] {
    background: var(--ink);
    color: var(--card);
  }

  .chip[data-tier='top'] {
    background: var(--accent);
  }

  .block {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  h3 {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .how {
    margin: 0;
    font-size: 14px;
    line-height: 1.45;
  }

  .record {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr);
    gap: 8px;
  }

  .col {
    font-size: 12px;
    font-weight: 700;
    color: var(--muted);
  }

  .mode {
    align-self: center;
    font-weight: 700;
    font-size: 14px;
  }

  .cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 6px 8px;
    border: 2px solid var(--ink);
    border-radius: 12px;
    background: var(--card);
    font-size: 12px;
  }

  .cell b {
    font-family: var(--font-head);
    font-size: 17px;
  }

  .cell.none {
    border: 2px dashed var(--line-strong);
    color: var(--off);
  }

  .play {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .play button {
    min-height: 48px;
    border-radius: 16px;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 15px;
    cursor: pointer;
  }

  .battle {
    border: none;
    background: var(--ink);
    color: var(--card);
    box-shadow: 4px 4px 0 var(--accent);
  }

  .duplicate {
    border: 2px solid var(--ink);
    background: var(--card);
    color: var(--ink);
  }

  .seven {
    margin-top: auto;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }

  .pick {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 6px 2px;
    border: 2px solid var(--line-strong);
    border-radius: 12px;
    background: transparent;
    color: var(--ink);
    cursor: pointer;
  }

  .pick[aria-pressed='true'] {
    border: 2.5px solid var(--ink);
    background: var(--card);
    box-shadow: 3px 3px 0 var(--accent);
  }

  .short {
    font-size: 10px;
    font-weight: 600;
    line-height: 1.1;
    text-align: center;
  }

  .back:focus-visible,
  .play button:focus-visible,
  .pick:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  /* Full screen: the seven on the left, the card on the right (UI.md §2.2, 1f). */
  @media (min-width: 960px) {
    .opponents {
      display: grid;
      grid-template-columns: minmax(280px, 440fr) minmax(0, 784fr);
      grid-template-rows: auto 1fr;
      grid-template-areas:
        'top top'
        'seven card';
      align-items: start;
      gap: 28px clamp(32px, 5vw, 72px);
      max-width: 1440px;
      padding: clamp(24px, 4.5vh, 40px) clamp(24px, 5vw, 72px) 48px;
    }

    .top {
      grid-area: top;
      gap: 20px;
    }

    .back {
      padding: 0 14px;
    }

    h1 {
      font-size: clamp(30px, 2.8vw, 40px);
    }

    .card {
      grid-area: card;
      gap: 18px;
      padding: 28px;
      border-width: 2.5px;
      border-radius: 24px;
      box-shadow: 5px 5px 0 var(--ink);
    }

    .who {
      gap: 22px;
    }

    h2 {
      font-size: 30px;
    }

    .role,
    .how,
    .mode {
      font-size: 17px;
    }

    .chip {
      font-size: 13px;
    }

    .cell {
      padding: 10px 12px;
    }

    .cell b {
      font-size: 22px;
    }

    .play button {
      min-height: 60px;
    }

    .seven {
      grid-area: seven;
      margin-top: 0;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .pick {
      flex-direction: row;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 16px;
    }

    .pick-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      text-align: left;
    }

    .pick-name {
      font-weight: 700;
      font-size: 15px;
      line-height: 1.2;
    }

    .pick-tier {
      font-size: 12px;
      color: var(--muted);
    }
  }
</style>
