// Step 012's gate: a person plays a Battle against Margo to its end, in both rule sets, in every
// engine and at both reference sizes (D-002, D-008) — the bot deciding in the app's own worker, its
// first turn shown at the pace, the rest skipped (D-028: Enter on full screen, the button on a phone).
// Margo reads the standings, so the person's moves reach her decisions; her card on screen must be
// the one the engine gives her in Node for the same seed and the same moves.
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

const SEED = 20261210;
const RULES = [
  { rules: 'classic', rounds: 13 },
  { rules: 'color', rounds: 17 },
] as const;

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });
const boxRows = (page: Page) => card(page).locator('button[aria-pressed]');

for (const { rules, rounds } of RULES) {
  test(`a ${rules} Battle against Margo plays to its end; her card is the engine's`, async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const phone = testInfo.project.name.endsWith('-phone');
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });

    await page.goto(`./?rules=${rules}&opponent=margo&seed=${SEED}`);
    await expect(page.getByText(`Battle · ${rules === 'classic' ? 'Classic' : 'Color'}`)).toBeVisible();

    for (let turn = 1; turn <= rounds; turn += 1) {
      await expect(heading(page)).toHaveText(`Turn ${turn} / ${rounds}`);
      await page.getByRole('button', { name: /^Roll/ }).click();
      const toCard = page.getByRole('button', { name: 'Score…' });
      if (phone) await toCard.click(); // a phone: the card is its own pane (P-1)
      await boxRows(page).and(page.locator(':enabled')).first().click();
      await page.getByRole('button', { name: /^Score \d+ in / }).click();

      // Margo's turn: the first at the pace, step by step; the rest skipped.
      const skip = page.getByRole('button', { name: /^Skip to the end of Margo’s turn/ });
      await expect(skip).toBeVisible();
      if (turn === 1) {
        await expect(page.getByText(/Margo · roll [123] of 3/)).toBeVisible();
      } else if (phone) {
        await skip.click();
      } else {
        await page.keyboard.press('Enter');
      }
      await expect(skip).toBeHidden({ timeout: 15_000 });
    }

    await expect(heading(page)).toHaveText('Match over');
    const shown = await card(page).locator('[data-seat="1"]').allTextContents();
    const expected = runInNewContext(`${harness}; Harness.botCard(${JSON.stringify(rules)}, 'margo', ${SEED})`) as (number | null)[];
    expect(shown.map((t) => Number(t.trim()))).toEqual(expected.map((v) => v ?? Number.NaN));
    await expect(page.getByTestId('opponent-final-total')).toHaveText(await page.getByTestId('opponent-grand-total').innerText());

    expect(page.workers()).toHaveLength(1); // the app's own worker decided, and never failed over (D-030)
    expect(errors).toEqual([]);
  });
}
