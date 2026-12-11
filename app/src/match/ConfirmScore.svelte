<script lang="ts">
  // Boundary: the confirm of P-3 — "Score N in X" with the grand total it leaves; until a box is
  // chosen, a disabled reminder to pick one. Under the tray on full screen, under the card on a phone.
  import { boxName, t } from '../strings';
  import type { MatchView } from './matchView';
  import { chosenBox, type Input, type Selection } from './selection';

  let { view, selection, act }: { view: MatchView; selection: Selection; act: (input: Input) => void } = $props();

  const chosen = $derived(chosenBox(view, selection));
</script>

<button type="button" class="confirm" disabled={chosen === null} onclick={() => act({ kind: 'confirm' })}>
  {#if chosen}
    <span class="label">{t('card.confirm', { score: chosen.score, box: boxName(chosen.box) })}</span>
    <span class="sub">{t('card.confirmSub', { total: chosen.totalAfter })}</span>
  {:else}
    <span class="label">{t('card.pick')}</span>
    <span class="sub">{t('card.pickSub')}</span>
  {/if}
</button>

<style>
  .confirm {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    width: 100%;
    min-height: 60px;
    background: var(--ink);
    color: var(--card);
    border: 2px solid var(--ink);
    border-radius: 18px;
    box-shadow: 4px 4px 0 var(--accent);
    cursor: pointer;
  }

  .confirm:disabled {
    background: var(--sum);
    border-color: var(--line-strong);
    color: var(--muted);
    box-shadow: none;
    cursor: default;
  }

  .label {
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 16px;
  }

  .sub {
    font-size: 12px;
    opacity: 0.85;
  }

  @media (min-width: 960px) {
    .confirm {
      min-height: 64px;
    }
  }
</style>
