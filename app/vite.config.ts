import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

// A relative base: the built site works under whatever path our website gives it (BUILD-PLAN §3.4).
// The PWA (step 021, BUILD-PLAN §3.3, D-045): the manifest, path-free too, and a service worker that
// precaches every built file — the bot's worker, the fonts, the portraits — so the game plays offline
// after its first visit. Our own code registers it (main.ts) and decides when a new version loads:
// on the main menu, never in a match. No worker in dev. Settings' About (D-051) reads the version and
// the day the build was made, fixed here when it is built.
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  base: './',
  // Fonts as files, never inlined as data: URLs — a site's CSP may allow fonts from 'self' only, as
  // robustagile.com's does (D-056); every other asset by Vite's default limit.
  build: { assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined) },
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(version),
    'import.meta.env.VITE_BUILD_DAY': JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Yacht Dice Game',
        short_name: 'Yacht Dice',
        description: 'Five dice, three rolls, a scorecard — Classic and Color, against seven characters.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f4efe6',
        theme_color: '#f4efe6',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Workbox takes js, css and html by default: the fonts, the icons and any image too
        globPatterns: ['**/*.{js,css,html,woff2,svg,png,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
});
