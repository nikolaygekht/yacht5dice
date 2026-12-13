<script lang="ts">
  // Boundary (view): a question before something is lost — a new game replacing the kept match
  // (D-047), the high scores cleared (D-048) — a native modal <dialog>, opened by showModal(): the
  // browser makes the page inert, keeps the focus inside, closes it on Esc and gives the focus back.
  // Cancel has the focus, so a stray Enter loses nothing; Esc cancels too. The answer is told at once
  // — by the button, or by `cancel` for Esc — not on `close` (as the leave question did, D-041:
  // Chromium fires `close` a task later).
  import { t } from '../strings';

  interface Props {
    open: boolean;
    title: string;
    text: string;
    /** The answer that loses it: "Start", "Clear". */
    confirm: string;
    onconfirm: () => void;
    oncancel: () => void;
  }
  let { open, title, text, confirm, onconfirm, oncancel }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });

  /** Closed some other way while still asked: nothing is lost. */
  function onclose(): void {
    if (open && dialog && !dialog.open) oncancel();
  }
</script>

<dialog bind:this={dialog} aria-labelledby="ask-title" aria-describedby="ask-text" {oncancel} {onclose}>
  <h1 id="ask-title">{title}</h1>
  <p id="ask-text">{text}</p>
  <div class="answers">
    <button type="button" class="confirm" onclick={onconfirm}>{confirm}</button>
    <!-- The safe answer has the focus in a question that can lose something (D-047). -->
    <!-- svelte-ignore a11y_autofocus -->
    <button type="button" class="cancel" onclick={oncancel} autofocus>{t('ask.cancel')}</button>
  </div>
</dialog>

<style>
  dialog {
    width: min(440px, calc(100vw - 48px));
    padding: clamp(20px, 3vw, 28px);
    border: 2px solid var(--ink-deep);
    border-radius: 22px;
    background: var(--card);
    color: var(--ink);
    box-shadow: 6px 6px 0 var(--ink-deep);
  }

  dialog:modal {
    overscroll-behavior: contain;
  }

  dialog::backdrop {
    background: rgb(15 22 38 / 0.55);
    overflow: hidden;
    overscroll-behavior: contain;
  }

  h1 {
    margin: 0 0 10px;
    font-family: var(--font-head);
    font-weight: 700;
    font-size: clamp(20px, 2vw, 24px);
  }

  p {
    margin: 0;
    font-size: 15px;
    line-height: 1.45;
    color: var(--muted);
  }

  .answers {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin-top: 18px;
  }

  button {
    min-height: 54px;
    border-radius: 14px;
    font-weight: 700;
    font-size: 16px;
    cursor: pointer;
  }

  .confirm {
    border: 2px solid var(--ink);
    background: var(--card);
  }

  .cancel {
    border: 2px solid var(--ink);
    background: var(--ink);
    color: var(--card);
  }

  button:focus-visible {
    outline: 3px dashed var(--accent);
    outline-offset: 3px;
  }
</style>
