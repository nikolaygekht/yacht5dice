<script lang="ts">
  // Boundary (view): the rules (D-052, D-053, UI.md 1j, 1k, 1h) — a Classic | Color switch, and for the
  // set shown: a turn; the scorecard, every box with the card's own hint and an example on dice; the
  // bonuses; the free Joker with its examples; the ways to play. Every number from the rules config
  // or the engine's scoring (rulesText.ts). A phone: one column; full screen: the words on the left,
  // the scorecard on the right.
  import type { BoxId } from '@yacht/engine';
  import { rulesConfig, type RulesName } from '../launch';
  import { boxHint, boxName, modeName, t } from '../strings';
  import DiceExample from './DiceExample.svelte';
  import { examples, jokerExample, rulesNumbers } from './rulesText';
  import { MODES } from './setup';

  let { rules, onswitch, onback }: { rules: RulesName; onswitch: (rules: RulesName) => void; onback: () => void } = $props();

  const config = $derived(rulesConfig(rules));
  const colored = $derived(rules === 'color');
  const numbers = $derived(rulesNumbers(config));
  const SECTIONS = [
    { id: 'upper', title: 'section.upper' },
    { id: 'lower', title: 'section.lower' },
    { id: 'color', title: 'section.color' },
  ] as const;
  const RULE_SETS = ['classic', 'color'] as const;
  const COLOR_BOXES: readonly BoxId[] = ['redFlush', 'greenFlush', 'blueFlush', 'colorFullHouse'];
  const UPPER: readonly BoxId[] = ['aces', 'twos', 'threes', 'fours', 'fives', 'sixes'];
  const sectionOf = (box: BoxId) => (UPPER.includes(box) ? 'upper' : COLOR_BOXES.includes(box) ? 'color' : 'lower');
  const card = $derived(
    SECTIONS.map((s) => ({ ...s, boxes: examples(config).filter((e) => sectionOf(e.box) === s.id) })).filter((s) => s.boxes.length > 0),
  );
  const turn = $derived([
    t('rules.turn1'),
    t('rules.turn2'),
    t('rules.turn3'),
    t('rules.turn4', { turns: numbers.turns }),
    ...(colored ? [t('rules.turnColor')] : []),
  ]);
  const jokerName = (box: BoxId) => (box === 'redFlush' ? t('rules.jokerFlush') : boxName(box));
</script>

<main class="rules" data-rules={rules}>
  <header class="top">
    <button type="button" class="back" onclick={onback} aria-label={t('match.menu')}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      <span class="desk-only">{t('match.menu')}</span>
    </button>
    <h1>{t('rules.title')}</h1>
  </header>

  <div class="switch" role="radiogroup" aria-label={t('rules.title')}>
    {#each RULE_SETS as r (r)}
      <button type="button" role="radio" aria-checked={rules === r} onclick={() => onswitch(r)}>{t(`rules.${r}`)}</button>
    {/each}
  </div>

  <div class="words">
    <section>
      <h2>{t('rules.turn')}</h2>
      {#each turn as line (line)}<p>· {line}</p>{/each}
    </section>

    <section class="bonuses">
      <h2>{t('rules.bonuses')}</h2>
      <p><b>{t('card.upperBonus')}</b> {t('rules.upperBonus', { points: numbers.upper.points, threshold: numbers.upper.threshold })}</p>
      <p><b>{t('card.yachtBonus')}</b> {t('rules.yachtBonus', { points: numbers.yachtBonus, yacht: numbers.yacht })}</p>
      {#if numbers.colorYachtBonus !== null}
        <p><b>{t('card.colorYachtBonus')}</b> {t('rules.colorYachtBonus', { points: numbers.colorYachtBonus, yacht: numbers.yacht })}</p>
      {/if}
    </section>

    <section class="joker">
      <h2>{t('rules.joker')}</h2>
      <p>{t('rules.jokerLead', { yacht: numbers.yacht })}</p>
      <DiceExample roll={jokerExample()} {colored} />
      <ul class="chips">
        {#each numbers.joker as j (j.box)}<li><b>{jokerName(j.box)}</b> {j.score}</li>{/each}
      </ul>
      <p class="muted">{t('rules.jokerBonus', { points: numbers.yachtBonus, yacht: numbers.yacht })}</p>
    </section>

    <section>
      <h2>{t('rules.modes')}</h2>
      {#each MODES as mode (mode.id)}<p><b>{modeName(mode.id)}.</b> {t(`modeDesc.${mode.id}`)}</p>{/each}
    </section>
  </div>

  <section class="card-part">
    <h2>{t('rules.card')}</h2>
    <div class="card">
      {#each card as s (s.id)}
        <div class="section">{t(s.title)}</div>
        {#each s.boxes as e (e.box)}
          <div class="box" data-box={e.box}>
            <span class="what">
              <b>{boxName(e.box)}</b>
              <span>{boxHint(e.box, config)}</span>
            </span>
            <DiceExample roll={e.roll} {colored} />
            <b class="score">= {e.score}</b>
          </div>
        {/each}
      {/each}
    </div>
  </section>
</main>

<style>
  .rules {
    display: flex;
    flex-direction: column;
    gap: 18px;
    max-width: 560px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: 20px 20px 32px;
  }

  /* A phone: the switch, a turn, the scorecard, then the rest (UI.md 1j). */
  .words {
    display: contents;
  }

  .words section:first-child {
    order: 1;
  }

  .card-part {
    order: 2;
  }

  .bonuses,
  .joker,
  .words section:last-child {
    order: 3;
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

  .switch {
    display: flex;
    gap: 8px;
  }

  .switch button {
    flex: 1;
    min-height: 44px;
    border: 2px solid var(--line-strong);
    border-radius: 12px;
    background: transparent;
    color: var(--ink);
    font-weight: 700;
    font-size: 15px;
    cursor: pointer;
  }

  .switch button[aria-checked='true'] {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--card);
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  h2 {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  p {
    margin: 0;
    font-size: 14px;
    line-height: 1.45;
  }

  .muted {
    color: var(--muted);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .chips li {
    padding: 4px 10px;
    border: 2px solid var(--ink);
    border-radius: 999px;
    background: var(--card);
    font-size: 13px;
  }

  .card {
    display: flex;
    flex-direction: column;
    border: 2px solid var(--ink);
    border-radius: 16px;
    background: var(--card);
    overflow: hidden;
  }

  .section {
    padding: 7px 14px 4px;
    border-top: 1px solid var(--line);
    background: var(--paper);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .section:first-child {
    border-top: none;
  }

  .box {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    padding: 6px 14px;
    border-top: 1px solid var(--line);
    font-size: 14px;
  }

  .what {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex-grow: 1;
    min-width: 0;
  }

  .what span {
    font-size: 12px;
    color: var(--muted);
  }

  .score {
    flex: none;
    width: 40px;
    text-align: right;
    font-family: var(--font-head);
  }

  .back:focus-visible,
  .switch button:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  /* Full screen: the words on the left, the scorecard on the right (UI.md §2.2, 1h). */
  @media (min-width: 960px) {
    .rules {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-areas:
        'top top'
        'switch card'
        'words card';
      grid-template-rows: auto auto 1fr;
      align-items: start;
      gap: 22px clamp(32px, 5vw, 72px);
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

    .switch {
      grid-area: switch;
      max-width: 360px;
    }

    .words {
      grid-area: words;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .card-part {
      grid-area: card;
    }

    p {
      font-size: 16px;
    }

    .box {
      min-height: 40px;
      font-size: 15px;
    }
  }
</style>
