<script lang="ts">
  // Boundary (view): the high scores (GAME-DESIGN §7.4, D-048, UI.md 1e) — six rows, Solo, Battle and
  // Duplicate, each in Classic and in Color: a row its mode's badge, its name, its rules with their dice
  // and its best Grand total, or none yet. Clear high scores asks first, and is disabled while every row
  // is empty. A phone: one column; full screen: the title and Clear on the left, the rows on the right.
  import { ROWS, type HighScores, type ScoreRow } from '../save/highScores';
  import { modeName, t } from '../strings';
  import Question from './Question.svelte';

  interface Props {
    scores: HighScores;
    /** Clear asked first. */
    asking: boolean;
    onback: () => void;
    onclear: () => void;
    onconfirm: () => void;
    oncancel: () => void;
  }
  let { scores, asking, onback, onclear, onconfirm, oncancel }: Props = $props();

  const DICE = { classic: ['var(--card)', 'var(--card)', 'var(--card)'], color: ['var(--die-red)', 'var(--die-green)', 'var(--die-blue)'] } as const;

  function rowOf(row: ScoreRow) {
    const [mode, rules] = row.split('.') as ['solo' | 'battle' | 'duplicate', 'classic' | 'color'];
    return {
      row,
      badge: mode === 'solo' ? t('scores.badgeSolo') : t(`modeBadge.${mode}`),
      mode: mode === 'solo' ? t('newGame.solo') : modeName(mode),
      rules: t(`rules.${rules}`),
      dice: DICE[rules],
    };
  }
  const rows = ROWS.map(rowOf);
  const empty = $derived(ROWS.every((row) => scores[row] === undefined));
</script>

<main class="scores">
  <div class="side">
    <button type="button" class="back" onclick={onback} aria-label={t('match.menu')}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      <span class="desk-only">{t('match.menu')}</span>
    </button>
    <h1>{t('scores.title')}</h1>
    <p class="note">{t('scores.note')}</p>
    <button type="button" class="clear" disabled={empty} onclick={onclear}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
      {t('scores.clear')}
    </button>
  </div>

  <ul class="rows">
    {#each rows as r (r.row)}
      {@const best = scores[r.row]}
      <li class="row" class:none={best === undefined} data-row={r.row}>
        <span class="badge" aria-hidden="true">{r.badge}</span>
        <span class="what">
          <span class="mode">{r.mode}</span>
          <span class="rules">
            <span class="dice" aria-hidden="true">{#each r.dice as fill, i (i)}<span style:background={fill}></span>{/each}</span>
            {r.rules}{#if best === undefined}<span aria-hidden="true">&nbsp;· {t('scores.none')}</span>{/if}
          </span>
        </span>
        {#if best === undefined}
          <span class="best" aria-label={t('scores.noneLabel')}>—</span>
        {:else}
          <span class="best">{best}</span>
        {/if}
      </li>
    {/each}
  </ul>
</main>

<Question open={asking} title={t('clear.title')} text={t('clear.text')} confirm={t('clear.confirm')} {onconfirm} {oncancel} />

<style>
  .scores {
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-width: 560px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: 20px 20px 24px;
  }

  /* A phone: one column, Clear at the bottom. */
  .side {
    display: contents;
  }

  .back {
    align-self: flex-start;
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

  svg {
    flex: none;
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

  .note {
    margin: 0;
    font-size: 14px;
    line-height: 1.4;
    color: var(--muted);
  }

  .clear {
    order: 1;
    margin-top: auto;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-height: 52px;
    border-radius: 16px;
    border: 2px solid var(--ink);
    background: var(--card);
    color: var(--ink);
    font-weight: 700;
    font-size: 15px;
    cursor: pointer;
  }

  .clear:disabled {
    border: 2px dashed var(--line-strong);
    background: transparent;
    color: var(--off);
    cursor: default;
  }

  .back:focus-visible,
  .clear:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 72px;
    padding: 0 12px;
    border: 2px solid var(--ink);
    border-radius: 16px;
    background: var(--card);
  }

  .row.none {
    border: 2px dashed var(--line-strong);
    background: transparent;
  }

  .badge {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: var(--ink);
    color: var(--card);
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 13px;
  }

  .none .badge {
    background: var(--line);
    color: var(--muted);
  }

  .what {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .mode {
    font-weight: 700;
    font-size: 16px;
  }

  .rules {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--muted);
  }

  .dice {
    display: flex;
    gap: 3px;
  }

  .dice span {
    width: 12px;
    height: 12px;
    border: 1.5px solid var(--ink);
    border-radius: 3px;
  }

  .best {
    margin-left: auto;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 26px;
    font-variant-numeric: tabular-nums;
  }

  .none .best {
    color: var(--off-line);
  }

  /* Full screen: the title and Clear on the left, the rows on the right (UI.md §2.2, 1d). */
  @media (min-width: 960px) {
    .scores {
      display: grid;
      grid-template-columns: minmax(280px, 440fr) minmax(0, 784fr);
      gap: clamp(32px, 5vw, 72px);
      max-width: 1440px;
      padding: clamp(28px, 5vh, 56px) clamp(24px, 5vw, 72px);
    }

    .side {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .back {
      padding: 0 14px;
    }

    h1 {
      font-size: clamp(36px, 3.4vw, 48px);
      line-height: 1.05;
    }

    .note {
      font-size: 17px;
      line-height: 1.5;
    }

    .clear {
      min-height: 60px;
      font-size: 16px;
    }

    /* The six rows fit a low window (960×655, D-039); at 900 high they are the sketch's. */
    .rows {
      justify-content: center;
      gap: clamp(8px, 1.6vh, 14px);
    }

    .row {
      gap: 18px;
      min-height: clamp(64px, 10.2vh, 92px);
      padding: 0 20px;
      border-radius: 18px;
    }

    .badge {
      width: 56px;
      height: 56px;
      font-size: 15px;
    }

    .mode {
      font-size: 19px;
    }

    .rules {
      font-size: 15px;
    }

    .dice span {
      width: 14px;
      height: 14px;
    }

    .best {
      font-size: 36px;
    }
  }
</style>
