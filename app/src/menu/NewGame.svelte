<script lang="ts">
  // Boundary (view): the new game (P-4, D-041). Full screen: one screen — mode and rules on the left,
  // the opponent (or the players) on the right, a summary and Start below. A phone: two steps by CSS,
  // as the match's panes (D-023) — mode and rules, then the opponent for a Battle or a Duplicate; the
  // step is the navigation's. Free game: solo, or face to face with the two names (D-042). The
  // choices are native radio groups and text fields: the keyboard and screen readers work without
  // our code.
  import type { RulesName } from '../launch';
  import type { OpponentId } from '../match/lineUp';
  import type { NewGameStep } from '../navigation';
  import { modeName, opponentName, t } from '../strings';
  import OpponentChoice from './OpponentChoice.svelte';
  import { MODES, NAME_MAX, againstBot, nameOf, type MenuMode, type Players, type Setup } from './setup';
  import Soon from './Soon.svelte';

  interface Props {
    step: NewGameStep;
    setup: Setup;
    onmode: (mode: MenuMode) => void;
    onrules: (rules: RulesName) => void;
    onopponent: (opponent: OpponentId) => void;
    onplayers: (players: Players) => void;
    onname: (i: 0 | 1, name: string) => void;
    onnext: () => void;
    onback: () => void;
    onstart: () => void;
  }
  let { step, setup, onmode, onrules, onopponent, onplayers, onname, onnext, onback, onstart }: Props = $props();

  const RULES: readonly RulesName[] = ['classic', 'color'];
  const PLAYERS: readonly Players[] = ['solo', 'faceToFace'];
  const SEATS = [0, 1] as const;
  /** Against a bot — Battle or Duplicate: an opponent is chosen. */
  const battle = $derived(againstBot(setup.mode));
  const rulesName = $derived(t(`rules.${setup.rules}`));
  const summary = $derived(
    battle
      ? t('newGame.summaryBattle', { mode: modeName(setup.mode), rules: rulesName, name: opponentName(setup.opponent) })
      : setup.players === 'faceToFace'
        ? t('newGame.summaryFaceToFace', { mode: modeName('freeGame'), rules: rulesName, first: nameOf(setup, 0), second: nameOf(setup, 1) })
        : t('newGame.summarySolo', { mode: modeName('freeGame'), rules: rulesName }),
  );
  const note = $derived(
    setup.mode === 'battle'
      ? t('newGame.noteBattle')
      : setup.mode === 'duplicate'
        ? t('newGame.noteDuplicate')
        : setup.players === 'faceToFace'
          ? t('newGame.noteFaceToFace')
          : t('newGame.noteSolo'),
  );
  const onOpponentStep = $derived(step === 'opponent' && battle);
  /** What a phone shows (P-4): against a bot, the choices and then the opponent, a step each;
   * Free game, both on one. Full screen shows both always. The one value the layout reads. */
  const phoneShows = $derived(!battle ? 'both' : onOpponentStep ? 'who' : 'choose');
</script>

<main class="new-game" data-shows={phoneShows}>
  <header class="top">
    <button type="button" class="back" onclick={onback} aria-label={t('newGame.back')}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
    <div class="heading">
      <h1>{onOpponentStep ? t('newGame.opponentTitle') : t('newGame.title')}</h1>
      {#if onOpponentStep}<span class="sub">{t('match.modeLine', { mode: modeName(setup.mode), rules: rulesName })}</span>{/if}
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
          <span class="legend" id="players-legend">{t('newGame.players')}</span>
          <div class="choices" role="radiogroup" aria-labelledby="players-legend">
            {#each PLAYERS as players (players)}
              <label class="card choice">
                <input
                  type="radio"
                  name="players"
                  value={players}
                  checked={players === setup.players}
                  aria-label={t(`newGame.${players}`)}
                  aria-describedby="players-sub-{players}"
                  onchange={() => onplayers(players)}
                />
                <span class="name">{t(`newGame.${players}`)}</span>
                <span class="desc" id="players-sub-{players}">{t(`newGame.${players}Sub`)}</span>
              </label>
            {/each}
          </div>
          {#if setup.players === 'faceToFace'}
            <div class="names">
              {#each SEATS as i (i)}
                <label class="field">
                  {t('newGame.name', { n: i + 1 })}
                  <input
                    type="text"
                    maxlength={NAME_MAX}
                    autocomplete="off"
                    placeholder={t('player.default', { n: i + 1 })}
                    value={setup.names[i]}
                    oninput={(event) => onname(i, event.currentTarget.value)}
                  />
                </label>
              {/each}
            </div>
            <span class="drawn">{t('newGame.drawn')}</span>
          {/if}
        </section>
      {/if}
    </div>
  </div>

  <footer class="bottom">
    <span class="summary desk-only"><b>{summary}</b> <span class="note">{note}</span></span>
    {#if battle && !onOpponentStep}
      <button type="button" class="go phone-only" onclick={onnext}>{t('newGame.next')}</button>
      <button type="button" class="go desk-only" onclick={onstart}>{t('newGame.start')}</button>
    {:else}
      <button type="button" class="go" onclick={onstart}>{setup.mode === 'battle' ? t('newGame.startBattle') : setup.mode === 'duplicate' ? t('newGame.startDuplicate') : t('newGame.start')}</button>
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

  .choices {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .choice {
    flex-direction: column;
    gap: 2px;
    padding: 10px 12px;
  }

  .names {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
    color: var(--muted);
  }

  .field input {
    min-height: 44px;
    padding: 0 10px;
    border: 2px solid var(--ink);
    border-radius: 10px;
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 16px;
  }

  .field input:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 2px;
  }

  .drawn {
    font-size: 12px;
    color: var(--muted);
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
    [data-shows='who'] .choose,
    [data-shows='choose'] .who {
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
      flex: none;
      white-space: nowrap;
      min-height: 60px;
      padding: 0 40px;
      border-radius: 16px;
      font-size: 18px;
    }
  }
</style>
