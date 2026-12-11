<script lang="ts">
  // Boundary (view): the "soon" mark on what has nothing behind it yet (D-041). Hidden from screen
  // readers: the control it marks says "— soon" in its own name.
  import { t } from '../strings';
</script>

<span class="soon" aria-hidden="true">{t('menu.soon')}</span>

<style>
  .soon {
    flex: none;
    padding: 1px 7px;
    border-radius: 999px;
    background: var(--soon);
    color: var(--muted);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.6px;
    text-transform: uppercase;
  }
</style>
