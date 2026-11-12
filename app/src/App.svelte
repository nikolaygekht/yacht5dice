<script lang="ts">
  import { version } from '@yacht/engine';
  import { t } from './strings';
</script>

<svelte:head>
  <title>{t('app.title')}</title>
</svelte:head>

<main data-engine-version={version()}>
  <h1>{t('app.title')}</h1>
</main>
