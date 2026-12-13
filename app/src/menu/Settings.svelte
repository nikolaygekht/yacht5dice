<script lang="ts">
  // Boundary (view): Settings (D-051, UI.md 1h, 1i, 1g) — the bot's pace, the hints, the key line,
  // each acting at once; your data, each clearing asked first through the one Question, a clearing
  // with nothing to clear disabled; About. A phone: one column; full screen: the game's settings on
  // the left, your data and About on the right.
  import { PACES, beatMs, type PaceName, type Settings } from '../settings/settings';
  import { t } from '../strings';
  import type { Clearing } from '../navigation';
  import Question from './Question.svelte';

  interface Props {
    settings: Settings;
    /** What there is to clear. */
    has: { readonly scores: boolean; readonly results: boolean; readonly match: boolean };
    /** The saved match in words, for its question. */
    match: string;
    about: { readonly version: string; readonly built: string | null };
    asking: Clearing | null;
    onchange: (changes: Partial<Settings>) => void;
    onask: (what: Clearing) => void;
    onconfirm: () => void;
    oncancel: () => void;
    onback: () => void;
  }
  let { settings, has, match, about, asking, onchange, onask, onconfirm, oncancel, onback }: Props = $props();

  const SWITCHES = [
    { key: 'boxHints', title: 'settings.boxHints', sub: 'settings.boxHintsSub' },
    { key: 'bestHints', title: 'settings.bestHints', sub: 'settings.bestHintsSub' },
    { key: 'keys', title: 'settings.keys', sub: 'settings.keysSub' },
  ] as const;

  const CLEARINGS = [
    { what: 'scores', label: 'settings.clearScores' },
    { what: 'results', label: 'settings.clearResults' },
    { what: 'match', label: 'settings.forgetMatch' },
  ] as const;

  const question = $derived(
    asking === 'scores'
      ? { title: t('clear.title'), text: t('clear.text'), confirm: t('clear.confirm') }
      : asking === 'results'
        ? { title: t('clearResults.title'), text: t('clearResults.text'), confirm: t('clear.confirm') }
        : { title: t('forget.title'), text: t('forget.text', { match }), confirm: t('forget.confirm') },
  );
  const seconds = (pace: PaceName) => String(beatMs(pace) / 1000);
  function flip(key: (typeof SWITCHES)[number]['key'], on: boolean): void {
    onchange(key === 'boxHints' ? { boxHints: on } : key === 'bestHints' ? { bestHints: on } : { keys: on });
  }
</script>

<main class="settings">
  <header class="top">
    <button type="button" class="back" onclick={onback} aria-label={t('match.menu')}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      <span class="desk-only">{t('match.menu')}</span>
    </button>
    <h1>{t('settings.title')}</h1>
  </header>

  <div class="column">
    <section aria-labelledby="pace-title">
      <h2 id="pace-title">{t('settings.pace')}</h2>
      <div class="paces" role="radiogroup" aria-labelledby="pace-title">
        {#each PACES as pace (pace)}
          <button type="button" role="radio" class="pace" aria-checked={settings.pace === pace} onclick={() => onchange({ pace })}>{t(`pace.${pace}`)}</button>
        {/each}
      </div>
      <p class="note">{t('settings.paceNote', { seconds: seconds(settings.pace) })}</p>
    </section>

    <section aria-labelledby="hints-title">
      <h2 id="hints-title">{t('settings.hints')}</h2>
      {#each SWITCHES as s (s.key)}
        <label class="switch-row">
          <span class="switch-text">
            <b>{t(s.title)}</b>
            <span>{t(s.sub)}</span>
          </span>
          <input type="checkbox" role="switch" checked={settings[s.key]} onchange={(e) => flip(s.key, e.currentTarget.checked)} />
        </label>
      {/each}
    </section>
  </div>

  <div class="column">
    <section aria-labelledby="data-title">
      <h2 id="data-title">{t('settings.data')}</h2>
      {#each CLEARINGS as c (c.what)}
        <button type="button" class="clearing" disabled={!has[c.what]} onclick={() => onask(c.what)}>
          <span>{t(c.label)}</span><span aria-hidden="true">…</span>
        </button>
      {/each}
      <p class="note">{t('settings.dataNote')}</p>
    </section>

    <section aria-labelledby="about-title" class="about">
      <h2 id="about-title">{t('settings.about')}</h2>
      <b>{t('settings.version', { version: about.version })}</b>
      {#if about.built}<span>{t('settings.built', { day: about.built })}</span>{/if}
      <span>{t('settings.fonts')}</span>
    </section>
  </div>
</main>

<Question open={asking !== null} title={question.title} text={question.text} confirm={question.confirm} {onconfirm} {oncancel} />

<style>
  .settings {
    display: flex;
    flex-direction: column;
    gap: 18px;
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

  .back svg {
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

  .column {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  section {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  h2 {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: var(--muted);
  }

  .paces {
    display: flex;
    gap: 8px;
  }

  .pace {
    flex: 1;
    min-height: 44px;
    border: 2px solid var(--line-strong);
    border-radius: 12px;
    background: transparent;
    color: var(--ink);
    font-weight: 700;
    font-size: 15px;
    cursor: pointer;
  }

  .pace[aria-checked='true'] {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--card);
  }

  .note {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }

  .switch-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border: 2px solid var(--ink);
    border-radius: 14px;
    background: var(--card);
    cursor: pointer;
  }

  .switch-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex-grow: 1;
    min-width: 0;
    font-size: 15px;
  }

  .switch-text span {
    font-size: 12px;
    color: var(--muted);
  }

  /* A switch: the checkbox drawn as the sketch's track and knob. */
  input[role='switch'] {
    appearance: none;
    flex: none;
    position: relative;
    width: 48px;
    height: 28px;
    margin: 0;
    border: 2px solid var(--ink);
    border-radius: 999px;
    background: var(--card);
    cursor: pointer;
  }

  input[role='switch']::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: var(--line-strong);
    transition: left 0.15s;
  }

  input[role='switch']:checked {
    background: var(--ink);
  }

  input[role='switch']:checked::after {
    left: 22px;
    background: var(--accent);
  }

  .clearing {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 48px;
    padding: 0 14px;
    border: 2px solid var(--ink);
    border-radius: 14px;
    background: var(--card);
    color: var(--ink);
    font-weight: 700;
    font-size: 15px;
    text-align: left;
    cursor: pointer;
  }

  .clearing span:last-child {
    color: var(--accent-dark);
  }

  .clearing:disabled {
    border: 2px dashed var(--line-strong);
    background: transparent;
    color: var(--off);
    cursor: default;
  }

  .clearing:disabled span:last-child {
    color: inherit;
  }

  .about {
    gap: 6px;
    font-size: 13px;
    color: var(--muted);
  }

  .about b {
    font-size: 15px;
    color: var(--ink);
  }

  .back:focus-visible,
  .pace:focus-visible,
  .clearing:focus-visible,
  input[role='switch']:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    input[role='switch']::after {
      transition: none;
    }
  }

  /* Full screen: two columns under the title (UI.md §2.2, 1g). */
  @media (min-width: 960px) {
    .settings {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-rows: auto 1fr;
      align-items: start;
      gap: 28px clamp(32px, 5vw, 72px);
      max-width: 1440px;
      padding: clamp(24px, 4.5vh, 40px) clamp(24px, 5vw, 72px) 48px;
    }

    .top {
      grid-column: 1 / -1;
      gap: 20px;
    }

    .back {
      padding: 0 14px;
    }

    h1 {
      font-size: clamp(30px, 2.8vw, 40px);
    }

    .column {
      gap: 28px;
    }

    .switch-text,
    .clearing,
    .about b {
      font-size: 17px;
    }
  }
</style>
