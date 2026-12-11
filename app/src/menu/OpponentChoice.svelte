<script lang="ts">
  // Boundary (view): the opponent's choice (UI.md §2, D-041) — the chosen one's card (portrait, name,
  // what they are like, their tier in each rule set, the rules being chosen marked) and the seven to
  // choose from, a radio group with each one's tier under these rules.
  import type { RulesName } from '../launch';
  import type { OpponentId } from '../match/lineUp';
  import Portrait from '../portraits/Portrait.svelte';
  import { opponentName, roleOf, t, tierName } from '../strings';
  import { opponentCards, tierOf } from './opponents';

  let { rules, opponent, onchoose }: { rules: RulesName; opponent: OpponentId; onchoose: (id: OpponentId) => void } = $props();

  const cards = $derived(opponentCards(rules));
  const RULES: readonly RulesName[] = ['classic', 'color'];
</script>

<div class="choice">
  <article class="chosen" aria-live="polite">
    <span class="phone-only"><Portrait who={opponent} size={88} shape="square" /></span>
    <span class="desk-only"><Portrait who={opponent} size={120} shape="square" /></span>
    <div class="about">
      <h2>{opponentName(opponent)}</h2>
      <p>{roleOf(opponent)}</p>
      <div class="tiers">
        {#each RULES as r (r)}
          <span class="tier {tierOf(opponent, r)}" class:here={r === rules}>
            {t('tier.in', { rules: t(`rules.${r}`), tier: tierName(tierOf(opponent, r)) })}
          </span>
        {/each}
      </div>
    </div>
  </article>

  <fieldset class="roster">
    <legend class="visually-hidden">{t('newGame.opponentTitle')}</legend>
    {#each cards as card (card.id)}
      <label class="pick">
        <input type="radio" name="opponent" value={card.id} checked={card.id === opponent} onchange={() => onchoose(card.id)} />
        <Portrait who={card.id} size={52} />
        <span class="short">{opponentName(card.id, 'short')}</span>
        <span class="tier-here">{tierName(card.tier)}</span>
      </label>
    {/each}
  </fieldset>
</div>

<style>
  .choice {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .chosen {
    display: flex;
    gap: 14px;
    align-items: center;
    padding: 14px;
    background: var(--card);
    border: 2px solid var(--ink);
    border-radius: 20px;
    box-shadow: 4px 4px 0 var(--ink);
  }

  .about {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  h2 {
    margin: 0;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 19px;
    line-height: 1.15;
  }

  p {
    margin: 0;
    font-size: 13px;
    line-height: 1.35;
    color: var(--muted);
  }

  .tiers {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .tier {
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    background: var(--sum);
    opacity: 0.75;
  }

  .tier.strong {
    background: var(--ink);
    color: var(--card);
  }

  .tier.top {
    background: var(--accent);
    color: var(--ink);
  }

  .tier.here {
    opacity: 1;
    outline: 2px solid var(--ink);
    outline-offset: 1px;
  }

  .roster {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    margin: 0;
    padding: 0;
    border: none;
  }

  .pick {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 8px 2px;
    border: 2px solid transparent;
    border-radius: 14px;
    cursor: pointer;
  }

  .pick:has(input:checked) {
    background: var(--card);
    border: 2.5px solid var(--accent);
  }

  .pick:has(input:focus-visible) {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }

  .pick input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .short {
    font-size: 12px;
    font-weight: 600;
    line-height: 1.2;
    text-align: center;
  }

  .tier-here {
    font-size: 11px;
    color: var(--muted);
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (min-width: 960px) {
    .chosen {
      gap: 20px;
      padding: 18px;
      border-radius: 22px;
      box-shadow: 5px 5px 0 var(--ink);
    }

    h2 {
      font-size: 24px;
    }

    p {
      font-size: 15px;
    }

    .tier {
      font-size: 13px;
    }

    .roster {
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 10px;
    }

    .pick {
      padding: 10px 4px;
      border: 2px solid var(--line-strong);
      border-radius: 16px;
    }

    .short {
      font-size: 13px;
    }

    .tier-here {
      font-size: 12px;
    }
  }
</style>
