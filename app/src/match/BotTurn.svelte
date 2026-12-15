<script lang="ts">
  // Boundary: a bot's turn in the tray (D-028) — its rolls, its dice and the ones it keeps; beneath,
  // its move and what it aims at, and with ?debug the quirk and the options it weighed with their raw
  // values (D-033, D-035); the button that skips to the end of its turn. Its rolls tumble as the
  // person's do (D-059): a roll is the count of rolls growing, from what it was when the tray was
  // shown — a turn shown again mid-way does not tumble. Renders the view, forwards the skip.
  import { untrack } from 'svelte';
  import { boxName, opponentName, t } from '../strings';
  import type { BotTurnView, Move } from './botTurnView';
  import Die from './Die.svelte';
  import { keptBits, rollMotion, type RollMotion } from './rollMotion';
  import type { Input } from './selection';

  let { bot, colored, debug, act }: { bot: BotTurnView; colored: boolean; debug: boolean; act: (input: Input) => void } = $props();

  let roll = $state<RollMotion | null>(null);
  let seen = untrack(() => bot.rollsUsed);
  let rolls = 0;
  // before the DOM shows the new dice, so they never show still for a frame
  $effect.pre(() => {
    const used = bot.rollsUsed;
    if (used === seen) return;
    const grew = used > seen;
    seen = used;
    roll = grew && bot.dice ? rollMotion(++rolls, keptBits(bot.dice.map((d) => d.kept))) : null;
  });

  const name = $derived(opponentName(bot.opponent, 'short'));
  const COLOR_CLASS = ['red', 'green', 'blue'] as const;
  const hint = $derived(bot.dice === null ? t('bot.pickingUp', { name }) : bot.move === null ? t('bot.looking', { name }) : '');
  const scoreText = (move: Extract<Move, { kind: 'score' }>) => t('bot.scores', { score: move.score, box: boxName(move.box) });
</script>

{#snippet chips(move: Extract<Move, { kind: 'keep' }>)}
  <span class="chips">
    {#each move.dice as d, i (i)}<span class="chip {colored ? COLOR_CLASS[d.color] : 'plain'}">{d.face}</span>{/each}
  </span>
{/snippet}

<div class="bot-turn">
  <div class="tray">
    <span class="rolls">
      {t('bot.rolls', { name, used: bot.rollsUsed })}
      <span class="dots" aria-hidden="true">
        {#each [0, 1, 2] as i (i)}<span class="dot" class:used={i < bot.rollsUsed}></span>{/each}
      </span>
    </span>
    <div class="dice">
      {#if bot.dice}
        {#each bot.dice as d, i (i)}
          <Die die={{ face: d.face, color: d.color, held: d.kept, canHold: false }} {colored} selected={false} ontap={() => {}} tag={t('die.kept')} motion={roll?.dice[i] ?? null} />
        {/each}
      {/if}
    </div>
    <span class="hint">{hint}</span>
  </div>

  {#if bot.move}
    <div class="reason" class:debugging={debug}>
      <div class="move">
        <span class="label desk-only">{t('bot.move', { name })}</span>
        {#if bot.move.kind === 'score'}
          <span class="what">{scoreText(bot.move)}</span>
        {:else if bot.move.dice.length === 0}
          <span class="what">{t('bot.rollsAll')}</span>
        {:else}
          <span class="what">{t('bot.keeps')} {@render chips(bot.move)}</span>
          <span class="sub">{t('bot.rollsAgain', { count: bot.move.rolls })}</span>
        {/if}
        {#if bot.targets.length > 0}
          <span class="aim">{t('bot.aiming')} <b>{bot.targets.map(boxName).join(' · ')}</b></span>
        {/if}
        {#if debug && bot.debug.quirk}
          <span class="quirk">{t('debug.quirk', { quirk: bot.debug.quirk })}</span>
        {/if}
      </div>
      {#if debug}
        <div class="weighed">
          <div class="weighed-head"><span>{t('debug.weighed')}</span><span>{t('debug.value')}</span></div>
          {#each bot.debug.options as option, i (i)}
            <div class="option" class:chosen={option.chosen}>
              <span class="option-move">
                {#if option.move.kind === 'score'}{scoreText(option.move)}{:else}{t('debug.keep')} {@render chips(option.move)}{/if}
              </span>
              <span class="value">{option.value.toFixed(1)}</span>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  <button type="button" class="skip" onclick={() => act({ kind: 'skip' })}>
    <span>{t('bot.skip', { name })} ▸▸</span>
    <span class="key desk-only">{t('bot.skipKey')}</span>
  </button>
</div>

<style>
  .bot-turn {
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex-grow: 1;
    min-height: 0;
  }

  .tray {
    --die-size: 56px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 12px 14px;
    background: var(--tray);
    border-radius: 22px;
    color: var(--paper);
    box-shadow: 0 0 0 3px var(--hold);
  }

  .rolls {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 600;
  }

  .dots {
    display: flex;
    gap: 4px;
  }

  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 2px solid var(--paper);
  }

  .dot.used {
    background: var(--paper);
  }

  .dice {
    min-height: 120px;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 10px;
  }

  .hint {
    min-height: 16px;
    text-align: center;
    font-size: 12px;
    color: var(--tray-text);
  }

  .reason {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    padding: 10px 12px;
    background: var(--card);
    border: 2px solid var(--ink);
    border-radius: 14px;
  }

  .move {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .label {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .what {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    font-weight: 700;
    font-size: 15px;
  }

  .sub,
  .aim {
    font-size: 13px;
    color: var(--muted);
  }

  .aim b {
    color: var(--ink);
  }

  .quirk {
    font-size: 12px;
    color: var(--accent-dark);
  }

  .chips {
    display: inline-flex;
    gap: 4px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 5px;
    font-size: 12px;
    font-weight: 700;
    color: var(--card);
  }

  .chip.plain {
    background: var(--card);
    color: var(--ink);
    border: 1.5px solid var(--ink);
  }

  .chip.red {
    background: var(--die-red);
  }

  .chip.green {
    background: var(--die-green);
  }

  .chip.blue {
    background: var(--die-blue);
  }

  .weighed {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding-top: 6px;
    border-top: 1.5px dashed var(--line-strong);
  }

  .weighed-head {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .option {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    min-height: 26px;
    padding: 1px 6px;
    border-radius: 7px;
    font-size: 13px;
  }

  .option.chosen {
    background: var(--ink);
    color: var(--card);
    font-weight: 700;
  }

  .option-move {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .value {
    font-variant-numeric: tabular-nums;
  }

  .skip {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 56px;
    border-radius: 16px;
    border: 2px solid var(--ink);
    background: var(--card);
    font-weight: 700;
    font-size: 15px;
    cursor: pointer;
  }

  .key {
    font-size: 12px;
    font-weight: 500;
    color: var(--muted);
  }

  @media (min-width: 960px) {
    .bot-turn {
      gap: 16px;
    }

    /* As in the person's tray (D-039). */
    .tray {
      --die-size: min(92px, 100cqi * 92 / 592);
      flex-grow: 1;
      gap: 16px;
      padding: min(22px, 100cqi * 22 / 592);
      border-radius: 26px;
    }

    .rolls {
      font-size: 15px;
    }

    .dice {
      flex-grow: 1;
      gap: min(22px, 100cqi * 22 / 592);
    }

    .hint {
      font-size: 14px;
    }

    .reason {
      padding: 14px 16px;
      border-radius: 18px;
    }

    .reason.debugging {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
      gap: 18px;
    }

    .reason.debugging .weighed {
      padding-top: 0;
      padding-left: 16px;
      border-top: none;
      border-left: 1.5px dashed var(--line-strong);
    }

    .what {
      font-family: var(--font-head);
      font-size: 18px;
    }

    /* A narrow middle column: the options weighed go under the move, not beside it (D-039). */
    @container (width < 480px) {
      .reason.debugging {
        grid-template-columns: minmax(0, 1fr);
        gap: 10px;
      }

      .reason.debugging .weighed {
        padding-top: 6px;
        padding-left: 0;
        border-top: 1.5px dashed var(--line-strong);
        border-left: none;
      }
    }

    .skip {
      min-height: 64px;
      border-radius: 18px;
      font-size: 16px;
    }
  }
</style>
