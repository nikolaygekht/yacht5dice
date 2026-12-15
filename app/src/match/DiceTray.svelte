<script lang="ts">
  // Boundary: the dice tray — the rolls used, the five dice, a hint, and the buttons: Roll, and on a
  // phone "Score…" to the card (P-1). Face to face it names whose turn it is (D-042). On full screen
  // Roll is the one button (D-049): "Score N in X" while a box is chosen, "Pick a box to score" when
  // no roll is left; a phone's confirm is under its card. While the dice are in the air (D-059) they
  // tumble, the hint is empty and the button says "Rolling…".
  import { DIE_INDEXES } from '@yacht/engine';
  import { boxName, t, whoName } from '../strings';
  import Die from './Die.svelte';
  import type { MatchView } from './matchView';
  import type { RollMotion } from './rollMotion';
  import { chosenBox, type Input, type Selection } from './selection';

  let {
    view,
    selection,
    act,
    roll = null,
    landing = false,
  }: { view: MatchView; selection: Selection; act: (input: Input) => void; roll?: RollMotion | null; landing?: boolean } = $props();

  const ROLLS = 3;
  const left = $derived(ROLLS - view.rollsUsed);
  const allHeld = $derived(view.dice?.every((d) => d.held) ?? false);
  const name = $derived(view.faceToFace && view.seats[view.me] ? whoName(view.seats[view.me].who) : null);
  const hint = $derived(
    landing
      ? ''
      : view.dice === null
      ? name
        ? t('tray.hintStartNamed', { name })
        : t('tray.hintStart')
      : left === 0
        ? t('tray.hintOut')
        : allHeld
          ? t('tray.hintAllHeld')
          : t('tray.hintHold'),
  );
  const rollLabel = $derived(
    landing ? t('tray.rolling') : view.rollsUsed === 0 ? t('tray.roll') : view.canRoll ? t('tray.rollLeft', { left }) : t('tray.noRolls'),
  );
  /** Only ever chosen on full screen while the dice show: a phone's card is its own pane. */
  const chosen = $derived(chosenBox(view, selection));
  const outOfRolls = $derived(view.dice !== null && left === 0 && !landing);
</script>

<div class="tray" data-landing={landing || null}>
  <div class="top">
    <span class="rolls">
      {name ? t('tray.rollsNamed', { name, used: view.rollsUsed }) : t('tray.rolls', { used: view.rollsUsed })}
      <span class="dots" aria-hidden="true">
        {#each [0, 1, 2] as i (i)}<span class="dot" class:used={i < view.rollsUsed}></span>{/each}
      </span>
    </span>
  </div>

  <div class="dice">
    {#if view.dice}
      {#each view.dice as die, i (i)}
        <Die
          {die}
          colored={view.rules === 'color'}
          selected={selection.focus === 'dice' && selection.die === i}
          ontap={() => act({ kind: 'tapDie', die: DIE_INDEXES[i] ?? 0 })}
          motion={roll?.dice[i] ?? null}
        />
      {/each}
    {:else}
      {#each DIE_INDEXES as i (i)}<span class="empty" aria-hidden="true"></span>{/each}
    {/if}
  </div>

  <span class="hint">{hint}</span>

  <div class="buttons">
    <button type="button" class="to-card phone-only" disabled={view.dice === null} onclick={() => act({ kind: 'showCard' })}>
      {t('tray.toScore')}
    </button>
    {#if chosen}
      <button type="button" class="roll score" onclick={() => act({ kind: 'confirm' })}>
        <span>{t('card.confirm', { score: chosen.score, box: boxName(chosen.box) })}</span>
        <span class="sub">{t('card.confirmSub', { total: chosen.totalAfter })}</span>
      </button>
    {:else}
      <button type="button" class="roll" disabled={!view.canRoll} onclick={() => act({ kind: 'roll' })}>
        {#if outOfRolls}<span class="phone-only">{rollLabel}</span><span class="desk-only">{t('card.pick')}</span>{:else}{rollLabel}{/if}
      </button>
    {/if}
  </div>
</div>

<style>
  .tray {
    --die-size: 56px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 16px 12px 14px;
    background: var(--tray);
    border-radius: 22px;
    color: var(--paper);
  }

  .top {
    display: flex;
    align-items: center;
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
    min-height: 150px;
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 10px;
  }

  .empty {
    width: var(--die-size);
    height: var(--die-size);
    border-radius: 12px;
    border: 2px dashed var(--tray-text);
    opacity: 0.5;
    margin-bottom: 32px;
  }

  .hint {
    text-align: center;
    font-size: 12px;
    color: var(--tray-text);
  }

  .buttons {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
    gap: 10px;
  }

  .to-card {
    min-height: 56px;
    border: 2px solid var(--ink-deep);
    border-radius: 16px;
    background: var(--card);
    color: var(--ink);
    font-weight: 700;
    font-size: 15px;
    cursor: pointer;
  }

  .roll {
    min-height: 56px;
    border-radius: 16px;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 16px;
    background: var(--accent);
    color: var(--ink);
    border: 2px solid var(--ink-deep);
    box-shadow: 4px 4px 0 var(--ink-deep);
    cursor: pointer;
  }

  .score {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    background: var(--paper);
    box-shadow: 4px 4px 0 var(--accent);
  }

  .sub {
    font-family: var(--font);
    font-size: 12px;
    font-weight: 600;
  }

  .roll:disabled,
  .to-card:disabled {
    background: var(--tray-off);
    color: var(--tray-text);
    border-color: #4a5a80;
    box-shadow: none;
    cursor: default;
  }

  @media (min-width: 960px) {
    /* The middle column scales as one picture: 92 px dice, 22 px gaps and padding at 592 px
       (D-039). */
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

    .buttons {
      grid-template-columns: minmax(0, 1fr);
    }

    .roll {
      min-height: 64px;
      font-size: 18px;
      border-radius: 18px;
    }
  }
</style>
