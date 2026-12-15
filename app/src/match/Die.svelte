<script lang="ts">
  // Boundary: one die — its pips; in Color its colour and its symbol ● ▲ ■ (P-2); held = raised,
  // ringed and marked "hold" (a bot's: "keeps"); the die the keyboard has selected framed (D-026,
  // full screen only). Rolled, it tumbles in place until it lands, its face flicking (D-059, UI.md
  // §4) — the flicking faces are the page's, never the match's; under reduced motion it changes at
  // once (D-060).
  import { onDestroy } from 'svelte';
  import { t } from '../strings';
  import type { DieView } from './matchView';
  import { reducedMotion } from './motionPreference';
  import { FLICK_MS, type DieMotion } from './rollMotion';

  let {
    die,
    colored,
    selected,
    ontap,
    tag = t('die.held'),
    motion = null,
  }: { die: DieView; colored: boolean; selected: boolean; ontap: () => void; tag?: string; motion?: DieMotion | null } = $props();

  /** A face shown while in the air: cosmetic, drawn here. */
  let flick = $state<{ face: number; color: number } | null>(null);
  let airborne = $state(false);
  let timers: ReturnType<typeof setTimeout>[] = [];
  const stop = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
  // a new roll of this die: in the air until it lands, flicking but under reduced motion
  let started = -1;
  $effect(() => {
    const m = motion;
    if (!m || m.id === started) return;
    started = m.id;
    stop();
    flick = null;
    airborne = false;
    if (reducedMotion()) return; // nothing is in the air: the new face at once (D-060)
    airborne = true;
    const flickUntil = m.lands - FLICK_MS / 2;
    const tick = (at: number) => {
      flick = { face: 1 + Math.floor(Math.random() * 6), color: Math.floor(Math.random() * 3) };
      if (at + FLICK_MS < flickUntil) timers.push(setTimeout(() => tick(at + FLICK_MS), FLICK_MS));
      else timers.push(setTimeout(() => (flick = null), flickUntil - at));
    };
    tick(0);
    timers.push(
      setTimeout(() => {
        airborne = false;
        flick = null;
      }, m.lands),
    );
  });
  onDestroy(stop);

  const face = $derived(flick?.face ?? die.face);
  const color = $derived(flick?.color ?? die.color);

  // The nine cells of a die face that hold a pip, by face.
  const PIPS: Record<number, readonly number[]> = {
    1: [4],
    2: [2, 6],
    3: [2, 4, 6],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const COLOR_CLASS = ['red', 'green', 'blue'] as const;
  const SYMBOL = ['●', '▲', '■'] as const;

  const label = $derived(
    airborne
      ? t('die.rolling')
      : colored
        ? t('die.labelColor', { face: die.face, color: t(`color.${die.color}`) })
        : t('die.label', { face: die.face }),
  );
</script>

<div class="slot">
  <button
    type="button"
    class="die {colored ? COLOR_CLASS[color] : 'plain'}"
    class:held={die.held}
    class:selected
    class:tumble-a={motion !== null && motion.id % 2 === 1}
    class:tumble-b={motion !== null && motion.id % 2 === 0}
    style:--lands={motion ? `${motion.lands}ms` : null}
    data-airborne={airborne || null}
    aria-pressed={die.held}
    aria-label={label}
    disabled={!die.canHold}
    onclick={ontap}
  >
    {#each [0, 1, 2, 3, 4, 5, 6, 7, 8] as cell (cell)}
      <span class="cell" class:pip={PIPS[face]?.includes(cell)}></span>
    {/each}
  </button>
  {#if colored}<span class="symbol" aria-hidden="true">{SYMBOL[color]}</span>{/if}
  <span class="tag" class:shown={die.held}>{tag}</span>
</div>

<style>
  .slot {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .die {
    appearance: none;
    margin: 0;
    width: var(--die-size, 56px);
    height: var(--die-size, 56px);
    padding: calc(var(--die-size, 56px) * 0.13);
    border-radius: calc(var(--die-size, 56px) * 0.22);
    border: 2.5px solid var(--ink-deep);
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-template-rows: repeat(3, 1fr);
    box-shadow: 4px 4px 0 var(--ink-deep);
    transition: transform 0.15s;
    cursor: pointer;
    /* the tumble moves these alone; at rest they are the identity (D-059) */
    translate: 0 0;
    rotate: 0deg;
    scale: 1;
  }

  /* A rolled die tumbles in place until it lands: a hop of 0.4 of its size, a wobble, two smaller
     bounces, a squash; two names so each roll starts afresh (UI.md §4, D-059). */
  .tumble-a {
    @media (prefers-reduced-motion: no-preference) {
      animation: tumble-a var(--lands) cubic-bezier(0.3, 0.7, 0.4, 1) both;
    }
  }

  .tumble-b {
    @media (prefers-reduced-motion: no-preference) {
      animation: tumble-b var(--lands) cubic-bezier(0.3, 0.7, 0.4, 1) both;
    }
  }

  @keyframes tumble-a {
    0% { translate: 0 0; rotate: 0deg; scale: 1; }
    18% { translate: 0 calc(var(--die-size, 56px) * -0.4); rotate: -18deg; }
    38% { translate: 0 0; rotate: 12deg; }
    52% { translate: 0 calc(var(--die-size, 56px) * -0.16); rotate: -7deg; }
    68% { translate: 0 0; rotate: 3deg; }
    78% { translate: 0 calc(var(--die-size, 56px) * -0.05); rotate: 0deg; scale: 1; }
    90% { translate: 0 0; scale: 1.07 0.94; }
    100% { translate: 0 0; rotate: 0deg; scale: 1; }
  }

  @keyframes tumble-b {
    0% { translate: 0 0; rotate: 0deg; scale: 1; }
    18% { translate: 0 calc(var(--die-size, 56px) * -0.4); rotate: 18deg; }
    38% { translate: 0 0; rotate: -12deg; }
    52% { translate: 0 calc(var(--die-size, 56px) * -0.16); rotate: 7deg; }
    68% { translate: 0 0; rotate: -3deg; }
    78% { translate: 0 calc(var(--die-size, 56px) * -0.05); rotate: 0deg; scale: 1; }
    90% { translate: 0 0; scale: 1.07 0.94; }
    100% { translate: 0 0; rotate: 0deg; scale: 1; }
  }

  .die:disabled {
    cursor: default;
  }

  .plain {
    background: var(--card);
    --pip: var(--ink);
  }

  .red {
    background: var(--die-red);
  }

  .green {
    background: var(--die-green);
  }

  .blue {
    background: var(--die-blue);
  }

  .held {
    transform: translateY(-16px);
    box-shadow:
      0 0 0 4px var(--tray),
      0 0 0 8px var(--hold);
  }

  .cell {
    justify-self: center;
    align-self: center;
    width: calc(var(--die-size, 56px) * 0.16);
    height: calc(var(--die-size, 56px) * 0.16);
  }

  .pip {
    border-radius: 50%;
    background: var(--pip, var(--card));
  }

  .symbol {
    font-size: 13px;
    color: var(--tray-text);
  }

  .tag {
    padding: 2px 9px;
    border-radius: 999px;
    background: var(--hold);
    color: var(--ink);
    font-size: 12px;
    font-weight: 700;
    visibility: hidden;
  }

  .tag.shown {
    visibility: visible;
  }

  /* On full screen the ring and the frame scale with the die: 4 + 4 px and 10 px at 92 (D-039). */
  @media (min-width: 960px) {
    .held {
      box-shadow:
        0 0 0 calc(var(--die-size) * 4 / 92) var(--tray),
        0 0 0 calc(var(--die-size) * 8 / 92) var(--hold);
    }

    .selected {
      outline: 3px dashed var(--card);
      outline-offset: calc(var(--die-size) * 10 / 92);
    }
  }
</style>
