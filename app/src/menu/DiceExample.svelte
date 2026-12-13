<script lang="ts">
  // Boundary (view): five dice drawn for an example on the Rules screen (D-052) — the match's look,
  // small and still: no button, no hold. In Color each die its colour and its symbol ● ▲ ■ (P-2). Read
  // out as one image: "Example: 3, 3, 3, 6, 6".
  import type { Roll } from '@yacht/engine';
  import { t } from '../strings';

  let { roll, colored }: { roll: Roll; colored: boolean } = $props();

  // The nine cells of a die face that hold a pip, by face — as the match's Die.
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
    t('rules.dice', {
      dice: roll.map((d) => (colored ? `${d.face} ${t(`color.${d.color}`)}` : String(d.face))).join(', '),
    }),
  );
</script>

<span class="dice" role="img" aria-label={label}>
  {#each roll as d, i (i)}
    <span class="slot">
      <span class="die {colored ? COLOR_CLASS[d.color] : 'plain'}">
        {#each [0, 1, 2, 3, 4, 5, 6, 7, 8] as cell (cell)}<span class="cell" class:pip={PIPS[d.face]?.includes(cell)}></span>{/each}
      </span>
      {#if colored}<span class="symbol">{SYMBOL[d.color]}</span>{/if}
    </span>
  {/each}
</span>

<style>
  .dice {
    display: flex;
    gap: 3px;
    flex: none;
  }

  .slot {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
  }

  .die {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-template-rows: repeat(3, 1fr);
    box-sizing: border-box;
    width: var(--example-die, 22px);
    height: var(--example-die, 22px);
    padding: 3px;
    border: 1.5px solid var(--ink);
    border-radius: 5px;
  }

  .plain {
    background: var(--card);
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

  .cell.pip {
    width: 3px;
    height: 3px;
    justify-self: center;
    align-self: center;
    border-radius: 50%;
    background: var(--ink);
  }

  .red .cell.pip,
  .green .cell.pip,
  .blue .cell.pip {
    background: var(--card);
  }

  .symbol {
    font-size: 8px;
    line-height: 1;
    color: var(--muted);
  }
</style>
