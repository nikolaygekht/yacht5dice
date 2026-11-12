import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// A relative base: the built site works under whatever path our website gives it (BUILD-PLAN §3.4).
export default defineConfig({
  base: './',
  plugins: [svelte()],
});
