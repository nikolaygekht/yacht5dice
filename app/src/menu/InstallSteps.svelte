<script lang="ts">
  // Boundary (view): how to install on an iPhone or iPad (step 021, D-045, UI.md §2.1 Phone 1c) —
  // Safari has no install prompt, so the steps of Add to Home Screen, with a picture of its toolbar.
  // A native modal <dialog>, as the leave question: Got it has the focus; it and Esc close it.
  import { t } from '../strings';

  let { open, onclose }: { open: boolean; onclose: () => void } = $props();

  let dialog: HTMLDialogElement | undefined = $state();

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });

  const SHARE = 'M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1';
</script>

<dialog bind:this={dialog} aria-labelledby="install-title" aria-describedby="install-text" oncancel={onclose} onclose={() => open && onclose()}>
  <h1 id="install-title">{t('install.title')}</h1>
  <p id="install-text">{t('install.text')}</p>
  <ol>
    <li>
      <span class="n">1</span>
      <span class="step">
        {t('install.share')}
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={SHARE} /></svg>
        {t('install.shareWhere')}
      </span>
    </li>
    <li>
      <span class="n">2</span>
      <span class="step">
        {t('install.add')}
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></svg>
      </span>
    </li>
    <li><span class="n">3</span><span class="step">{t('install.confirm')}</span></li>
  </ol>
  <div class="toolbar" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 5l-7 7 7 7" /></svg>
    <svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 5l7 7-7 7" /></svg>
    <span class="share"><svg viewBox="0 0 24 24" width="20" height="20"><path d={SHARE} /></svg></span>
    <svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /></svg>
    <svg viewBox="0 0 24 24" width="20" height="20"><rect x="4" y="4" width="16" height="16" rx="3" /><rect x="8" y="8" width="12" height="12" rx="2" /></svg>
  </div>
  <span class="caption" aria-hidden="true">{t('install.toolbar')}</span>
  <button type="button" class="ok" onclick={onclose} autofocus>{t('install.ok')}</button>
</dialog>

<style>
  dialog {
    width: min(440px, calc(100vw - 40px));
    padding: clamp(20px, 3vw, 28px);
    border: 2px solid var(--ink-deep);
    border-radius: 22px;
    background: var(--card);
    color: var(--ink);
    box-shadow: 6px 6px 0 var(--ink-deep);
  }

  dialog::backdrop {
    background: rgb(15 22 38 / 0.55);
  }

  h1 {
    margin: 0 0 10px;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: 20px;
  }

  p {
    margin: 0 0 14px;
    font-size: 15px;
    line-height: 1.4;
    color: var(--muted);
  }

  ol {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0 0 16px;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .n {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--ink);
    color: var(--card);
    font-weight: 700;
    font-size: 14px;
  }

  .step {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 15px;
    line-height: 1.35;
  }

  svg {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .toolbar {
    display: flex;
    justify-content: space-around;
    align-items: center;
    height: 52px;
    border-radius: 14px;
    background: var(--line);
    color: var(--muted);
  }

  .share {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    border: 3px solid var(--accent);
    border-radius: 50%;
    color: var(--ink);
  }

  .caption {
    display: block;
    margin: 6px 0 16px;
    text-align: center;
    font-size: 11px;
    font-weight: 700;
    color: var(--accent-dark);
  }

  .ok {
    width: 100%;
    min-height: 52px;
    border: none;
    border-radius: 14px;
    background: var(--ink);
    color: var(--card);
    font-weight: 700;
    font-size: 16px;
    cursor: pointer;
  }

  .ok:focus-visible {
    outline: 3px dashed var(--accent);
    outline-offset: 3px;
  }
</style>
