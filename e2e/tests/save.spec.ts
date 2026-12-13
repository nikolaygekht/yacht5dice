// Step 022's gate (D-047): a match is kept on the device after every action. Reopened — offline too —
// the main menu's Continue game plays on from the same roll; a Battle reopened in Margo's turn plays
// on as it would have, her card the engine's in Node for the same seed and moves. Chromium and WebKit
// at both sizes, real IndexedDB, real page loads.
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { build, type Rollup } from 'vite';

let harness = '';

test.beforeAll(async () => {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, minify: false, lib: { entry: fileURLToPath(new URL('../harness/battle.ts', import.meta.url)), formats: ['iife'], name: 'Harness' } },
  });
  harness = ((Array.isArray(out) ? out[0] : out) as Rollup.RollupOutput).output[0].code;
});

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });
const dice = (page: Page) => page.getByRole('button', { name: /^Die/ }).evaluateAll((d) => d.map((x) => x.getAttribute('aria-label')));
const columns = (page: Page, seat: number) => card(page).locator(`[data-seat="${seat}"]`).allTextContents();

/** Roll once and write the first box open — the harness's policy for the person. */
async function personPlays(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Roll/ }).click();
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);
  const toCard = page.getByRole('button', { name: 'Score…' });
  if (await toCard.isVisible()) await toCard.click(); // a phone: the card is its own pane
  await card(page).locator('button[aria-pressed]').and(page.locator(':enabled')).first().click();
  await page.getByRole('button', { name: /^Score \d+ in / }).click();
}

test('a solo match reopened, offline: Continue game plays on from the same roll, to the end', async ({ page, context }) => {
  test.setTimeout(120_000);
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.getByRole('button', { name: 'New game' }).click();
  await page.getByRole('radio', { name: 'Free game' }).check({ force: true });
  await page.getByRole('button', { name: /^Start/ }).locator('visible=true').click();
  for (let turn = 0; turn < 3; turn += 1) await personPlays(page);
  await page.getByRole('button', { name: /^Roll/ }).click(); // mid-turn: the dice on the table
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);
  const rolled = await dice(page);
  const toCard = page.getByRole('button', { name: 'Score…' });
  if (await toCard.isVisible()) await toCard.click();
  const written = await columns(page, 0);

  await context.setOffline(true);
  await page.goto('./'); // the page closed and opened again
  await expect(heading(page)).toHaveText('Yacht Dice Game');
  await page.getByRole('button', { name: 'Continue game' }).click();
  await expect(heading(page)).toHaveText('Turn 4 / 13');
  expect(await dice(page)).toEqual(rolled);
  if (await toCard.isVisible()) await toCard.click();
  expect(await columns(page, 0)).toEqual(written);

  await card(page).locator('button[aria-pressed]').and(page.locator(':enabled')).first().click();
  await page.getByRole('button', { name: /^Score \d+ in / }).click();
  for (let turn = 5; turn <= 13; turn += 1) await personPlays(page);
  await expect(heading(page)).toHaveText('Match over');
  await page.getByRole('button', { name: 'Menu' }).last().click();
  await expect(page.getByRole('button', { name: 'Continue game' })).toBeDisabled(); // a finished match is not kept
});

test('a Battle reopened in Margo’s turn: she plays on as unbroken — her card is the engine’s', async ({ page }) => {
  test.setTimeout(180_000);
  const SEED = 20261215;
  await page.goto(`./?rules=classic&opponent=margo&seed=${SEED}`);
  await personPlays(page);
  await expect(page.getByText(/^Margo · roll/)).toBeVisible({ timeout: 15_000 }); // in her turn

  await page.goto('./');
  await page.getByRole('button', { name: 'Continue game' }).click();
  const skip = page.getByRole('button', { name: /^Skip to the end of Margo’s turn/ });
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
  for (let turn = 2; turn <= 13; turn += 1) {
    await expect(heading(page)).toHaveText(`Turn ${turn} / 13`);
    await personPlays(page);
  }
  await expect(heading(page)).toHaveText('Match over');
  const shown = await columns(page, 1);
  const expected = runInNewContext(`${harness}; Harness.botCard('classic', 'margo', ${SEED})`) as (number | null)[];
  expect(shown.map((t) => Number(t.trim()))).toEqual(expected.map((v) => v ?? Number.NaN));
});
