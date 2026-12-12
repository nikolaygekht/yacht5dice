// Build tool (step 021): renders the app's PNG icons from their SVG sources in app/public/icons/ with
// Playwright's Chromium — the same pixels in every run, no image library. Run once when an SVG
// changes (`npm run icons --workspace=@yacht/e2e`); the PNGs are committed beside their sources.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const dir = fileURLToPath(new URL('../../app/public/icons/', import.meta.url));

/**
 * Each PNG: its source and size. The maskable keeps its dice in the middle 80% for Android's masks;
 * the iPhone's is the plain icon made full bleed and opaque — iOS only rounds its corners.
 */
const ICONS = [
  { out: 'icon-192.png', source: 'icon.svg', size: 192, fullBleed: false },
  { out: 'icon-512.png', source: 'icon.svg', size: 512, fullBleed: false },
  { out: 'maskable-512.png', source: 'maskable.svg', size: 512, fullBleed: false },
  { out: 'apple-touch-icon.png', source: 'icon.svg', size: 180, fullBleed: true },
] as const;

const browser = await chromium.launch();
try {
  for (const { out, source, size, fullBleed } of ICONS) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    let svg = readFileSync(dir + source, 'utf8').replace('<svg ', `<svg width="${size}" height="${size}" `);
    if (fullBleed) svg = svg.replace(' rx="112"', '');
    await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`);
    await page.screenshot({ path: dir + out, omitBackground: true });
    await page.close();
    console.log(`${out}: ${size}×${size}`);
  }
} finally {
  await browser.close();
}
