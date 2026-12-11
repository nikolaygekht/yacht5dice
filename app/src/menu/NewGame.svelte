<script lang="ts">
  // Boundary (view): the new game (P-4, D-041). Full screen: one screen — mode and rules on the left,
  // the opponent (or the players) on the right, a summary and Start below. A phone: two steps by CSS,
  // as the match's panes (D-023) — mode and rules, then the opponent for a Battle; the step is the
  // navigation's. The choices are native radio groups: the arrows, Tab and screen readers work
  // without our code. Duplicate and adding players are shown, disabled, "soon" (D-040).
  import type { RulesName } from '../launch';
  import type { OpponentId } from '../match/lineUp';
  import type { NewGameStep } from '../navigation';
  import { modeName, opponentName, t } from '../strings';
  import OpponentChoice from './OpponentChoice.svelte';
  import { MODES, type MenuMode, type Setup } from './setup';
  import Soon from './Soon.svelte';

  interface Props {
    step: NewGameStep;
    setup: Setup;
    onmode: (mode: MenuMode) => void;
    onrules: (rules: RulesName) => void;
    onopponent: (opponent: OpponentId) => void;
    onnext: () => void;
    onback: () => void;
    onstart: () => void;
  }
  let { step, setup, onmode, onrules, onopponent, onnext, onback, onstart }: Props = $props();

  const RULES: readonly RulesName[] = ['classic', 'color'];
  const battle = $derived(setup.mode === 'battle');
  const rulesName = $derived(t(`rules.${setup.rules}`));
  const summary = $derived(
    battle
      ? t('newGame.summaryBattle', { mode: modeName('battle'), rules: rulesName, name: opponentName(setup.opponent) })
      : t('newGame.summarySolo', { mode: modeName('freeGame'), rules: rulesName }),
  );
  const onOpponentStep = $derived(step === 'opponent' && battle);
</script>

<main class="new-game" data-step={onOpponentStep ? 'opponent' : 'modeRules'} data-mode={setup.mode}>
  <header class="top">
    <button type="button" class="back" onclick={onback} aria-label={t('newGame.back')}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
    <div class="heading">
      <h1>{onOpponentStep ? t('newGame.opponentTitle') : t('newGame.title')}</h1>
      {#if onOpponentStep}<span class="sub">{t('match.modeLine', { mode: modeName('battle'), rules: rulesName })}</span>{/if}
    </div>
  </header>

  <div class="columns">
    <div class="choose">
      <fieldset>
        <legend>{t('newGame.mode')}</legend>
        <div class="modes">
          {#each MODES as mode (mode.id)}
            <label class="card mode" class:off={!mode.available}>
              <input
                type="radio"
                name="mode"
                value={mode.id}
                checked={mode.id === setup.mode}
                disabled={!mode.available}
                aria-label={mode.available ? modeName(mode.id) : t('menu.soonLabel', { item: modeName(mode.id) })}
                aria-describedby="mode-desc-{mode.id}"
                onchange={() => onmode(mode.id)}
              />
              <span class="badge">{t(`modeBadge.${mode.id}`)}</span>
              <span class="text">
                <span class="name">{modeName(mode.id)}{#if !mode.available}<Soon />{/if}</span>
                <span class="desc" id="mode-desc-{mode.id}">{t(`modeDesc.${mode.id}`)}</span>
              </span>
            </label>
          {/each}
        </div>
      </fieldset>

      <fieldset>
        <legend>{t('newGame.rules')}</legend>
        <div class="rules">
          {#each RULES as rules (rules)}
            <label class="card rule">
              <input
                type="radio"
                name="rules"
                value={rules}
                checked={rules === setup.rules}
                aria-label={t(`rules.${rules}`)}
                aria-describedby="rules-desc-{rules}"
                onchange={() => onrules(rules)}
              />
              <span class="dots {rules}" aria-hidden="true"><span></span><span></span><span></span></span>
              <span class="name">{t(`rules.${rules}`)}</span>
              <span class="desc" id="rules-desc-{rules}">{t(`rulesDesc.${rules}`)}</span>
            </label>
          {/each}
        </div>
      </fieldset>
    </div>

    <div class="who">
      {#if battle}
        <section class="opponent" aria-labelledby="opponent-legend">
          <span class="legend desk-only" id="opponent-legend">{t('newGame.opponent')}</span>
          <OpponentChoice rules={setup.rules} opponent={setup.opponent} onchoose={onopponent} />
        </section>
      {:else}
        <section class="players" aria-labelledby="players-legend">
          <span class="legend" id="players-legend">{t('newGame.players', { count: 1 })}</span>
          <div class="player">
            <span class="you">{t('player.you')}</span>
            <span class="player-name">{t('player.you')}</span>
            <span class="player-kind">{t('newGame.solo')}</span>
          </div>
          <button type="button" class="add" disabled aria-label={t('menu.soonLabel', { item: t('newGame.addPlayer') })}>
            {t('newGame.addPlayer')}
            <Soon />
          </button>
        </section>
      {/if}
    </div>
  </div>

  <footer class="bottom">
    <span class="summary desk-only"><b>{summary}</b> <span class="note">{battle ? t('newGame.noteBattle') : t('newGame.noteSolo')}</span></span>
    {#if battle && !onOpponentStep}
      <button type="button" class="go phone-only" onclick={onnext}>{t('newGame.next')}</button>
      <button type="button" class="go desk-only" onclick={onstart}>{t('newGame.start')}</button>
    {:else}
      <button type="button" class="go" onclick={onstart}>{battle ? t('newGame.startBattle') : t('newGame.start')}</button>
    {/if}
  </footer>
</main>

<style>
  .new-game {
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-width: 560px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: 20px 20px 24px;
  }

  .top {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 48px;
  }

  .back {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    border: 2px solid var(--ink);
    background: var(--card);
    cursor: pointer;
  }

  .back svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .heading {
    display: flex;
    flex-direction: column;
  }

  h1 {
    margin: 0;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 22px;
  }

  .sub {
    font-size: 13px;
    color: var(--muted);
  }

  .columns {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .choose {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  fieldset {
    margin: 0;
    padding: 0;
    border: none;
    min-width: 0;
  }

  legend,
  .legend {
    padding: 0;
    margin-bottom: 10px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .legend {
    display: block;
  }

  .modes {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .rules {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .card {
    position: relative;
    display: flex;
    border: 2px solid var(--line-strong);
    border-radius: 16px;
    cursor: pointer;
  }

  .card input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .card:has(input:checked) {
    background: var(--card);
    border: 2.5px solid var(--ink);
    box-shadow: 4px 4px 0 var(--accent);
  }

  .card:has(input:focus-visible) {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  .card.off {
    border-style: dashed;
    color: var(--off);
    cursor: default;
  }

  .mode {
    align-items: center;
    gap: 14px;
    padding: 12px 14px;
  }

  .badge {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    border-radius: 12px;
    background: var(--line);
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 14px;
  }

  .mode:has(input:checked) .badge {
    background: var(--ink);
    color: var(--card);
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .name {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    font-size: 16px;
  }

  .desc {
    font-size: 13px;
    line-height: 1.35;
    color: var(--muted);
  }

  .rule {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 12px 14px;
  }

  .dots {
    display: flex;
    gap: 4px;
  }

  .dots span {
    width: 16px;
    height: 16px;
    border-radius: 4px;
    border: 1.5px solid var(--ink);
    background: var(--card);
  }

  .dots.color span:nth-child(1) {
    background: var(--die-red);
  }

  .dots.color span:nth-child(2) {
    background: var(--die-green);
  }

  .dots.color span:nth-child(3) {
    background: var(--die-blue);
  }

  .players {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border: 2px dashed var(--off-line);
    border-radius: 14px;
  }

  .player {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 36px;
  }

  .you {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--ink);
    color: var(--card);
    font-weight: 700;
    font-size: 12px;
  }

  .player-name {
    flex-grow: 1;
    font-weight: 600;
  }

  .player-kind {
    font-size: 13px;
    color: var(--muted);
  }

  .add {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 40px;
    border: 2px dashed var(--line-strong);
    border-radius: 10px;
    background: transparent;
    color: var(--off);
    font-weight: 600;
  }

  .bottom {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 20px;
  }

  .go {
    flex-grow: 1;
    min-height: 58px;
    padding: 0 28px;
    border: none;
    border-radius: 18px;
    background: var(--ink);
    color: var(--card);
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 17px;
    box-shadow: 4px 4px 0 var(--accent);
    cursor: pointer;
  }

  .go:focus-visible,
  .back:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  /* A phone: one step at a time (P-4). */
  @media (max-width: 959.98px) {
    [data-step='opponent'] .choose,
    [data-step='modeRules'][data-mode='battle'] .who {
      display: none;
    }
  }

  /* Full screen: one screen — the choices beside the opponent, the summary and Start below (P-4). */
  @media (min-width: 960px) {
    .new-game {
      max-width: 1440px;
      gap: clamp(14px, 2.4vh, 22px);
      padding: clamp(20px, 3vh, 28px) clamp(24px, 3.3vw, 48px) clamp(20px, 3vh, 32px);
    }

    h1 {
      font-size: clamp(24px, 2.1vw, 30px);
    }

    .columns {
      display: grid;
      grid-template-columns: minmax(300px, 420px) minmax(0, 1fr);
      gap: clamp(24px, 2.8vw, 40px);
      align-items: start;
    }

    .modes {
      gap: 12px;
    }

    .mode {
      padding: clamp(8px, 1.4vh, 12px) 16px;
    }

    .name {
      font-size: 17px;
    }

    .desc {
      font-size: 14px;
    }

    .players {
      padding: 16px;
    }

    .bottom {
      padding: 14px 20px;
      background: var(--card);
      border: 2px solid var(--ink);
      border-radius: 20px;
    }

    .summary {
      flex-grow: 1;
      font-size: 16px;
    }

    .note {
      color: var(--muted);
    }

    .go {
      flex-grow: 0;
      min-height: 60px;
      padding: 0 40px;
      border-radius: 16px;
      font-size: 18px;
    }
  }
</style>
