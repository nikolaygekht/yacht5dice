<script lang="ts">
  // Boundary: the phone's "You can score" — the three best boxes, picked by matchView; a tap chooses
  // the box and shows the card (P-1, P-3).
  import { boxName, t } from '../strings';
  import type { MatchView } from './matchView';
  import type { Input } from './selection';

  let { view, act }: { view: MatchView; act: (input: Input) => void } = $props();
</script>

{#if view.dice}
  <div class="hints phone-only">
    <span class="title">{t('best.title')}</span>
    {#if view.best.length > 0}
      <div class="options">
        {#each view.best as option (option.box)}
          <button type="button" class="option" onclick={() => act({ kind: 'tapBox', box: option.box })}>
            <span class="name">{boxName(option.box)}</span>
            <span class="points">+{option.score}</span>
          </button>
        {/each}
      </div>
    {:else}
      <span class="none">{t('best.none')}</span>
    {/if}
  </div>
{/if}

<style>
  .hints {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .title {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .options {
    display: flex;
    gap: 8px;
  }

  .option {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: 8px 10px;
    border: 2px solid var(--ink);
    border-radius: 12px;
    background: var(--card);
    text-align: left;
    cursor: pointer;
  }

  .name {
    font-size: 12px;
    line-height: 1.2;
    color: var(--muted);
  }

  .points {
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 17px;
    color: var(--accent-dark);
  }

  .none {
    font-size: 13px;
    color: var(--muted);
  }
</style>
