<script lang="ts">
  // Boundary (view): the question before leaving a match (D-041) — a native modal <dialog>, opened by
  // showModal(): the browser makes the page inert, keeps the focus inside, closes it on Esc and gives
  // the focus back. Stay has the focus, so a stray Enter keeps the match; Esc stays too. The answer is
  // told at once — by the button, or by `cancel` for Esc — not on `close`: Chromium fires `close` a
  // task later, and a key pressed meanwhile would still find the question open. `close` only catches
  // a dialog closed any other way.
  import { t } from '../strings';

  let { open, onstay, onleave }: { open: boolean; onstay: () => void; onleave: () => void } = $props();

  let dialog: HTMLDialogElement | undefined = $state();

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });

  /**
   * Closed some other way while the question is still open: the match stays. A late `close` from an
   * earlier closing finds the dialog open again, asked anew, and is ignored.
   */
  function onclose(): void {
    if (open && dialog && !dialog.open) onstay();
  }
</script>

<dialog bind:this={dialog} aria-labelledby="leave-title" aria-describedby="leave-text" oncancel={onstay} {onclose}>
  <h1 id="leave-title">{t('leave.title')}</h1>
  <p id="leave-text">{t('leave.text')}</p>
  <div class="answers">
    <button type="button" class="leave" onclick={onleave}>{t('leave.leave')}</button>
    <!-- The safe answer has the focus in a question that can lose a match (D-041). -->
    <!-- svelte-ignore a11y_autofocus -->
    <button type="button" class="stay" onclick={onstay} autofocus>{t('leave.stay')}</button>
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

  .leave {
    border: 2px solid var(--ink);
    background: var(--card);
  }

  .stay {
    border: 2px solid var(--ink);
    background: var(--ink);
    color: var(--card);
  }

  button:focus-visible {
    outline: 3px dashed var(--accent);
    outline-offset: 3px;
  }
</style>
