<script lang="ts">
  // Boundary (view): the main menu (UI.md §2, D-041). New game; every other item of the sketch shown
  // and disabled until something is behind it ("soon"); the opponents with their tiers, each opening
  // the new game as a Battle against them. A phone: one column — the brand, Continue, New game, the
  // items, a strip of portraits. Full screen: the brand and the items on the left; Continue, the
  // opponents and the modes on the right. Step 021 (D-045): Install under the items, where it can do
  // something — the browser's own prompt, or the iPhone's steps; a new version above them all. High
  // scores open their screen (D-048); Opponents, and full screen's "Your record against each", theirs
  // (D-050); Settings, theirs (D-051); Rules, theirs (D-052) — nothing is "soon" any more. Step 031
  // (D-061): at the foot, open source and who supports it, each a link to a new tab.
  import type { OpponentId } from '../match/lineUp';
  import Portrait from '../portraits/Portrait.svelte';
  import { modeName, opponentName, t, tierName } from '../strings';
  import type { InstallOffer } from '../pwa/offers';
  import InstallSteps from './InstallSteps.svelte';
  import Logo from './Logo.svelte';
  import { opponentCards } from './opponents';
  import { MODES } from './setup';

  interface Props {
    onnew: (opponent: OpponentId | null) => void;
    install?: InstallOffer;
    updateReady?: boolean;
    oninstall?: () => void;
    onupdate?: () => void;
    /** A match is kept (D-047). */
    canContinue?: boolean;
    oncontinue?: () => void;
    /** The kept match no longer played: said once. */
    dropped?: boolean;
    onscores?: () => void;
    onopponents?: () => void;
    onsettings?: () => void;
    onrules?: () => void;
  }
  let { onnew, install = null, updateReady = false, oninstall = () => {}, onupdate = () => {}, canContinue = false, oncontinue = () => {}, dropped = false, onscores = () => {}, onopponents = () => {}, onsettings = () => {}, onrules = () => {} }: Props = $props();

  let stepsOpen = $state(false);
  /** The browser's own prompt, or the steps where there is none (D-045). */
  function installClicked(): void {
    if (install === 'steps') stepsOpen = true;
    else oninstall();
  }

  /** Where the credits lead (D-057, D-061). */
  const REPOSITORY = 'https://github.com/nikolaygekht/yacht5dice';
  const SUPPORTER = 'https://robustagile.com/';

  const classic = opponentCards('classic');
  const color = opponentCards('color');
  const opponents = classic.map((c, i) => ({ id: c.id, classic: c.tier, color: color[i]?.tier ?? c.tier }));

  const ITEMS = [
    { key: 'menu.highScores', icon: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3' },
    { key: 'menu.opponents', icon: 'M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6M12.5 8a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0' },
    { key: 'menu.rules', icon: 'M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7M8 11h5' },
    { key: 'menu.settings', icon: 'M15.5 12a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1' },
  ] as const;
  const OPENS: Record<(typeof ITEMS)[number]['key'], () => void> = {
    'menu.highScores': () => onscores(),
    'menu.opponents': () => onopponents(),
    'menu.rules': () => onrules(),
    'menu.settings': () => onsettings(),
  };
</script>

<main class="menu">
  <div class="left">
    {#if updateReady}
      <div class="update" role="status">
        <span class="update-text"><b>{t('update.title')}</b><span>{t('update.text')}</span></span>
        <button type="button" class="restart" onclick={onupdate}>{t('update.restart')}</button>
      </div>
    {/if}

    <header class="brand">
      <span class="phone-only"><Logo width={240} /></span>
      <span class="desk-only"><Logo width={300} /></span>
      <h1>{t('app.title')}</h1>
      <p class="tagline">{t('menu.tagline')}</p>
    </header>

    <button type="button" class="new" onclick={() => onnew(null)}>{t('menu.newGame')}</button>

    <div class="items">
      {#each ITEMS as item (item.key)}
        <button type="button" class="item on" onclick={OPENS[item.key]}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d={item.icon} /></svg>
          <span class="label">{t(item.key)}</span>
        </button>
      {/each}
    </div>

    {#if install}
      <button type="button" class="install" onclick={installClicked}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 19h14" /></svg>
        <span class="install-text">
          <b>{t('menu.install')}</b>
          <span class="phone-only">{t('menu.installPhone')}</span>
          <span class="desk-only">{t('menu.installDesk')}</span>
        </span>
      </button>
    {/if}

    <div class="credits">
      <a class="credit" href={REPOSITORY} target="_blank" rel="noopener" aria-label={t('menu.openSource')}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14" /></svg>
        <span class="credit-text"><b>{t('menu.openSourceMain')}</b><span>{t('menu.openSourceSub')}</span></span>
      </a>
      <a class="credit" href={SUPPORTER} target="_blank" rel="noopener" aria-label={t('menu.supportedBy')}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" /></svg>
        <span class="credit-text"><span>{t('menu.supportedBySub')}</span><b>{t('menu.supportedByMain')}</b></span>
      </a>
    </div>
  </div>

  <div class="right">
    <!-- D-047: enabled while a match is kept; otherwise disabled, without "soon" -->
    <button type="button" class="item continue" class:on={canContinue} disabled={!canContinue} onclick={oncontinue}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
      <span class="label">{t('menu.continue')}</span>
    </button>
    {#if dropped}<p class="dropped" role="status">{t('menu.keptDropped')}</p>{/if}

    <section class="opponents" aria-labelledby="opponents-title">
      <div class="opponents-head">
        <h2 id="opponents-title">{t('menu.opponents')}</h2>
        <span class="hint">{t('menu.opponentsHint')}</span>
      </div>
      <div class="cards">
        {#each opponents as o (o.id)}
          <button type="button" class="opponent" onclick={() => onnew(o.id)} aria-label={opponentName(o.id)}>
            <span class="phone-only"><Portrait who={o.id} size={40} /></span>
            <span class="desk-only"><Portrait who={o.id} size={56} /></span>
            <span class="who desk-only">
              <span class="name">{opponentName(o.id)}</span>
              <!-- a line each: one line did not fit beside the portrait and broke anywhere (D-049) -->
              <span class="tiers">
                <span>{t('tier.of', { rules: t('rules.classic'), tier: tierName(o.classic) })}</span>
                <span>{t('tier.of', { rules: t('rules.color'), tier: tierName(o.color) })}</span>
              </span>
            </span>
          </button>
        {/each}
        <button type="button" class="record desk-only" onclick={onopponents}>{t('menu.record')} →</button>
      </div>
    </section>

    <div class="modes desk-only">
      {#each MODES as mode (mode.id)}
        <div class="mode">
          <span class="mode-name">{modeName(mode.id)}</span>
          <span class="mode-desc">{t(`modeDesc.${mode.id}`)}</span>
        </div>
      {/each}
    </div>
  </div>
</main>

<InstallSteps open={stepsOpen} onclose={() => (stepsOpen = false)} />

<style>
  .menu {
    display: flex;
    flex-direction: column;
    gap: 18px;
    max-width: 560px;
    min-height: 100dvh;
    margin: 0 auto;
    padding: 28px 20px 24px;
  }

  /* A phone: one column, the two halves' items in the sketch's order. */
  .left,
  .right {
    display: contents;
  }

  .brand {
    order: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .continue,
  .dropped {
    order: 2;
  }

  .new {
    order: 3;
  }

  .items {
    order: 4;
  }

  .install {
    order: 5;
  }

  .opponents {
    order: 7;
    margin-top: auto;
  }

  .credits {
    order: 6;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .credit {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 52px;
    padding: 6px 12px;
    border: 2px solid var(--ink);
    border-radius: 14px;
    background: var(--card);
    color: var(--ink);
    text-decoration: none;
  }

  .credit:hover {
    box-shadow: 3px 3px 0 var(--accent);
  }

  .credit svg {
    flex: none;
    fill: none;
    stroke: var(--accent);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .credit-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    font-size: 12px;
    line-height: 1.25;
    color: var(--muted);
  }

  .credit-text b {
    font-size: 15px;
    color: var(--ink);
  }

  .credit:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  h1 {
    margin: 0;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 34px;
    line-height: 1.05;
    letter-spacing: 0.5px;
    text-align: center;
    text-transform: uppercase;
  }

  .tagline {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }

  .new {
    min-height: 60px;
    border: none;
    border-radius: 18px;
    background: var(--ink);
    color: var(--card);
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 18px;
    box-shadow: 4px 4px 0 var(--accent);
    cursor: pointer;
  }

  .update {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 10px 10px 14px;
    border: 2px solid var(--accent);
    border-radius: 16px;
    background: var(--card);
  }

  .update-text,
  .install-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
    font-size: 12px;
    color: var(--muted);
  }

  .update-text b,
  .install-text b {
    font-size: 14px;
    color: var(--ink);
  }

  .restart {
    margin-left: auto;
    flex: none;
    min-height: 40px;
    padding: 0 16px;
    border: none;
    border-radius: 12px;
    background: var(--accent);
    color: var(--card);
    font-weight: 700;
    font-size: 14px;
    cursor: pointer;
  }

  .install {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 6px 14px;
    border: 2px solid var(--ink);
    border-radius: 16px;
    background: var(--card);
    color: var(--ink);
    text-align: left;
    cursor: pointer;
  }

  .install-text b {
    font-size: 15px;
  }

  .install svg {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .new:focus-visible,
  .restart:focus-visible,
  .install:focus-visible,
  .opponent:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  .items {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .item {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 10px;
    min-height: 52px;
    padding: 6px 12px;
    border: 2px dashed var(--line-strong);
    border-radius: 14px;
    background: transparent;
    color: var(--off);
    font-weight: 600;
    font-size: 15px;
    text-align: left;
  }

  .item svg {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .continue {
    border-radius: 18px;
  }

  .item.on {
    border: 2px solid var(--ink);
    background: var(--card);
    color: var(--ink);
    cursor: pointer;
  }

  .item.on:focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }

  .continue.on {
    font-weight: 700;
  }

  .dropped {
    margin: -8px 0 0;
    font-size: 13px;
    color: var(--muted);
  }

  .opponents {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px;
    border: 2px dashed var(--off-line);
    border-radius: 18px;
  }

  .opponents-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }

  h2 {
    margin: 0;
    font-size: 14px;
    font-weight: 700;
  }

  .hint {
    font-size: 12px;
    color: var(--muted);
  }

  .cards {
    display: flex;
    justify-content: space-between;
    gap: 4px;
  }

  .opponent {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }

  /* Full screen: two halves side by side (UI.md §2.2). */
  @media (min-width: 960px) {
    .menu {
      display: grid;
      /* Proportional with a floor: at 1440 the sketch's 440 and 784; narrower, both shrink (D-039). */
      grid-template-columns: minmax(280px, 440fr) minmax(0, 784fr);
      align-items: start;
      gap: clamp(32px, 5vw, 72px);
      max-width: 1440px;
      padding: clamp(28px, 5vh, 56px) clamp(24px, 5vw, 72px);
    }

    .left,
    .right {
      display: flex;
      flex-direction: column;
      gap: 24px;
      min-width: 0;
    }

    /* The sketch's order within each half, not the phone's. */
    .brand,
    .continue,
    .dropped,
    .new,
    .items,
    .install,
    .opponents,
    .credits {
      order: 0;
    }

    .credits {
      gap: 14px;
    }

    .credit {
      min-height: 56px;
      padding: 6px 16px;
      border-radius: 16px;
    }

    .credit-text b {
      font-size: 16px;
    }

    .brand {
      align-items: flex-start;
      gap: 12px;
    }

    h1 {
      font-size: clamp(36px, 3.9vw, 56px);
      text-align: left;
    }

    .tagline {
      font-size: 17px;
    }

    .new {
      min-height: 68px;
      border-radius: 20px;
      font-size: 21px;
      box-shadow: 5px 5px 0 var(--accent);
    }

    .item {
      min-height: 56px;
      padding: 6px 16px;
      border-radius: 16px;
      font-size: 16px;
    }

    .continue {
      min-height: 72px;
      padding: 0 24px;
      border-radius: 22px;
      font-size: 18px;
    }

    .opponents {
      margin-top: 0;
      gap: 16px;
      padding: 0;
      border: none;
    }

    h2 {
      font-family: var(--font-head);
      font-size: 22px;
    }

    .hint {
      font-size: 14px;
    }

    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 14px;
    }

    .opponent {
      padding: 12px;
      border: 2px solid var(--ink);
      border-radius: 16px;
      background: var(--card);
    }

    .opponent:hover {
      box-shadow: 3px 3px 0 var(--accent);
    }

    .who {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }

    .name {
      font-weight: 700;
      font-size: 15px;
      line-height: 1.2;
    }

    .tiers {
      display: flex;
      flex-direction: column;
      font-size: 12px;
      color: var(--muted);
    }

    .record {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px;
      border: 2px solid var(--ink);
      border-radius: 16px;
      background: var(--card);
      color: var(--ink);
      font-size: 14px;
      font-weight: 600;
      text-align: center;
      cursor: pointer;
    }

    .record:focus-visible {
      outline: 3px solid var(--accent);
      outline-offset: 3px;
    }

    .modes {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 14px;
    }

    .mode {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px;
      border: 2px solid var(--line-strong);
      border-radius: 16px;
    }

    .mode-name {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 1.2px;
      text-transform: uppercase;
      color: var(--muted);
    }

    .mode-desc {
      font-size: 14px;
      line-height: 1.4;
    }
  }
</style>
