<script lang="ts">
  // Boundary (view): the logo — five dice, two white and the three colours (UI.md §4), from the
  // sketch's main menu. Decorative: the heading beside it names the game.
  let { width }: { width: number } = $props();

  const DICE = [
    { x: 26, y: 44, turn: -14, fill: 'var(--card)', pip: 'var(--ink)' },
    { x: 73, y: 36, turn: 8, fill: 'var(--die-red)', pip: 'var(--card)' },
    { x: 120, y: 42, turn: -4, fill: 'var(--die-green)', pip: 'var(--card)' },
    { x: 167, y: 36, turn: 10, fill: 'var(--die-blue)', pip: 'var(--card)' },
    { x: 214, y: 44, turn: -10, fill: 'var(--card)', pip: 'var(--ink)' },
  ];
  const PIPS = [[-9, -9], [9, -9], [0, 0], [-9, 9], [9, 9]];
</script>

<svg viewBox="0 0 240 80" {width} height={(width * 80) / 240} aria-hidden="true">
  {#each DICE as die, i (i)}
    <g transform="translate({die.x} {die.y}) rotate({die.turn})">
      <rect x="-19" y="-19" width="38" height="38" rx="8" fill={die.fill} stroke="var(--ink)" stroke-width="2.5" />
      {#each PIPS as [cx, cy], p (p)}<circle {cx} {cy} r="3.4" fill={die.pip} />{/each}
    </g>
  {/each}
</svg>

<style>
  svg {
    display: block;
    max-width: 100%;
    height: auto;
  }
</style>
