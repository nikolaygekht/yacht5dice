<script lang="ts">
  // Boundary: one die — its pips; in Color its colour and its symbol ● ▲ ■ (P-2); held = raised,
  // ringed and marked "hold" (a bot's: "keeps"); the die the keyboard has selected framed (D-026,
  // full screen only).
  import { t } from '../strings';
  import type { DieView } from './matchView';

  let {
    die,
    colored,
    selected,
    ontap,
    tag = t('die.held'),
  }: { die: DieView; colored: boolean; selected: boolean; ontap: () => void; tag?: string } = $props();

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
    colored ? t('die.labelColor', { face: die.face, color: t(`color.${die.color}`) }) : t('die.label', { face: die.face }),
  );
</script>

<div class="slot">
  <button
    type="button"
    class="die {colored ? COLOR_CLASS[die.color] : 'plain'}"
    class:held={die.held}
    class:selected
    aria-pressed={die.held}
    aria-label={label}
    disabled={!die.canHold}
    onclick={ontap}
  >
    {#each [0, 1, 2, 3, 4, 5, 6, 7, 8] as cell (cell)}
      <span class="cell" class:pip={PIPS[die.face]?.includes(cell)}></span>
    {/each}
  </button>
  {#if colored}<span class="symbol" aria-hidden="true">{SYMBOL[die.color]}</span>{/if}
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
