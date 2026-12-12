// Step 016's gate: a Duplicate against Margo plays to its end, her card the one the engine gives her
// in Node for the same seed and the same moves, and her first roll of a round the person's (GAME-DESIGN
// §7.3); two people face to face, chosen in the menus, play to the end, the turns alternating and the
// end naming the winner (§7.1, D-042). In every engine at both reference sizes.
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

const SEED = 20261212;
const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });
const boxRows = (page: Page) => card(page).locator('button[aria-pressed]');
const dieLabels = (page: Page) => page.locator('.tray').getByRole('button', { name: /^Die/ }).evaluateAll((d) => d.map((x) => x.getAttribute('aria-label')));

/** Roll once and write the first box open — the harness's policy for the person. */
async function personPlays(page: Page, phone: boolean): Promise<void> {
  await page.getByRole('button', { name: /^Roll/ }).click();
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);
  if (phone) await page.getByRole('button', { name: 'Score…' }).click();
  await boxRows(page).and(page.locator(':enabled')).first().click();
  await page.getByRole('button', { name: /^Score \d+ in / }).click();
}

test('a Classic Duplicate against Margo plays to its end; her card is the engine’s, her first roll the person’s', async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  const phone = testInfo.project.name.endsWith('-phone');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(`./?rules=classic&opponent=margo&mode=duplicate&seed=${SEED}`);
  await expect(page.getByText('Duplicate · Classic').first()).toBeVisible();

  // Round 1 at the pace: the person's first roll, then Margo's — the same dice (§7.3).
  await page.getByRole('button', { name: /^Roll/ }).click();
  const mine = await page.getByRole('button', { name: /^Die/ }).evaluateAll((d) => d.map((x) => x.getAttribute('aria-label')));
  if (phone) await page.getByRole('button', { name: 'Score…' }).click();
  await boxRows(page).and(page.locator(':enabled')).first().click();
  await page.getByRole('button', { name: /^Score \d+ in / }).click();
  await expect(page.getByText('Margo · roll 1 of 3')).toBeVisible({ timeout: 15_000 });
  expect(await dieLabels(page)).toEqual(mine);

  const skip = page.getByRole('button', { name: /^Skip to the end of Margo’s turn/ });
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
  for (let turn = 2; turn <= 13; turn += 1) {
    await expect(heading(page)).toHaveText(`Turn ${turn} / 13`);
    await personPlays(page, phone);
  }

  await expect(heading(page)).toHaveText('Match over');
  const shown = await card(page).locator('[data-seat="1"]').allTextContents();
  const expected = runInNewContext(`${harness}; Harness.botCard('classic', 'margo', ${SEED}, 'duplicate')`) as (number | null)[];
  expect(shown.map((t) => Number(t.trim()))).toEqual(expected.map((v) => v ?? Number.NaN));
  expect(page.workers()).toHaveLength(1); // the app's own worker decided (D-030)
  expect(errors).toEqual([]);
});

test('two people face to face, chosen in the menus, play to the end; the turns alternate and the end names the winner', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const phone = testInfo.project.name.endsWith('-phone');
  await page.goto('./');
  await page.getByRole('button', { name: 'New game' }).click();
  await page.getByRole('radio', { name: 'Free game' }).check({ force: true });
  await page.getByRole('radio', { name: 'Face to face' }).check({ force: true });
  await page.getByRole('textbox', { name: 'Player 1' }).fill('Anna');
  await page.getByRole('textbox', { name: 'Player 2' }).fill('Ben');
  await page.getByRole('button', { name: /^Start/ }).locator('visible=true').click();

  const first = (await page.getByText(/ moves first — drawn at the start/).textContent())?.split(' moves first')[0];
  expect(['Anna', 'Ben']).toContain(first);
  const second = first === 'Anna' ? 'Ben' : 'Anna';

  for (let turn = 0; turn < 26; turn += 1) {
    const name = turn % 2 === 0 ? first : second;
    await expect(heading(page)).toHaveText(`Turn ${Math.floor(turn / 2) + 1} / 13`);
    await expect(page.getByText(`${name} — roll the dice to start your turn`)).toBeVisible();
    await personPlays(page, phone);
  }

  await expect(heading(page)).toHaveText('Match over');
  const a = Number(await page.getByTestId('final-total').textContent());
  const b = Number(await page.getByTestId('opponent-final-total').textContent());
  await expect(page.getByText(a === b ? 'A draw' : `${a > b ? first : second} wins`)).toBeVisible();
});

test('face to face, two names of 16 wide letters fit: the page no wider than the screen, each total inside its panel', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('./');
  await page.getByRole('button', { name: 'New game' }).click();
  await page.getByRole('radio', { name: 'Free game' }).check({ force: true });
  await page.getByRole('radio', { name: 'Face to face' }).check({ force: true });
  const names = ['WWWWWWWWWWWWWWWW', 'MMWWMMWWMMWWMMWW'];
  await page.getByRole('textbox', { name: 'Player 1' }).fill(names[0]);
  await page.getByRole('textbox', { name: 'Player 2' }).fill(names[1]);
  await page.getByRole('button', { name: /^Start/ }).locator('visible=true').click();
  await expect(page.getByText(/ moves first — drawn at the start/)).toBeVisible();

  const fits = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
    for (const id of ['player-total', 'player-total-1']) {
      const total = page.getByTestId(id);
      const box = await total.boundingBox();
      const panel = await total.locator('xpath=ancestor::div[contains(@class, "panel")][1]').boundingBox();
      expect(box && panel).toBeTruthy();
      if (!box || !panel) return;
      expect(box.x).toBeGreaterThanOrEqual(panel.x);
      expect(box.x + box.width).toBeLessThanOrEqual(panel.x + panel.width);
    }
    for (const name of names) await expect(page.getByTitle(name).first()).toBeAttached(); // cut on screen, whole in its title
  };
  const phone = test.info().project.name.endsWith('-phone');
  const pageFits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  await fits();
  if (phone) {
    await page.getByRole('button', { name: /^Roll/ }).click();
    await page.getByRole('button', { name: 'Score…' }).click(); // the card's columns, named
    await pageFits();
    await boxRows(page).and(page.locator(':enabled')).first().click();
    await page.getByRole('button', { name: /^Score \d+ in / }).click();
  } else {
    await personPlays(page, phone);
  }
  await fits(); // the other's panel now on turn
  for (let turn = 1; turn < 26; turn += 1) await personPlays(page, phone);
  await expect(heading(page)).toHaveText('Match over');
  await pageFits(); // the end: the winner named, the whole card
});

test('on a phone, Duplicate chosen in the menus shows the opponent only on its own step, and starts a Duplicate', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.endsWith('-phone'), 'the steps are a phone’s (P-4)');
  const picker = page.getByRole('radio', { name: /Margo/ });
  await page.goto('./');
  await page.getByRole('button', { name: 'New game' }).click();
  await page.getByRole('radio', { name: 'Duplicate' }).check({ force: true });
  await expect(picker).toBeHidden();

  await page.getByRole('button', { name: 'Choose opponent →' }).click();
  await expect(picker).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Duplicate' })).toBeHidden();
  await expect(page.getByRole('button', { name: /^Start/ }).locator('visible=true')).toHaveText('Start duplicate →');

  await page.getByRole('button', { name: 'Back' }).click();
  await expect(picker).toBeHidden();
  await page.getByRole('button', { name: 'Choose opponent →' }).click();
  await picker.check({ force: true });
  await page.getByRole('button', { name: 'Start duplicate →' }).click();
  await expect(page.getByText('Duplicate · Classic').first()).toBeVisible();
});
