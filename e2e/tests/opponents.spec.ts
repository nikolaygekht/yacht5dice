// Step 025's gate (D-050): a Battle against Timmy played to its end shows on the Opponents screen —
// won or lost, with its total as the best — still after the page is opened again; Duplicate → on the
// card opens the new game on Duplicate. Chromium and WebKit at both sizes, real IndexedDB.
import { expect, test, type Page } from '@playwright/test';

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });

/** Roll once and write the first box open. */
async function personPlays(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Roll/ }).click();
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);
  const toCard = page.getByRole('button', { name: 'Score…' });
  if (await toCard.isVisible()) await toCard.click(); // a phone: the card is its own pane
  await card(page).locator('button[aria-pressed]').and(page.locator(':enabled')).first().click();
  await page.getByRole('button', { name: /^Score \d+ in / }).click();
}

test('a Battle’s end is in your record against that opponent, after a reload too; Duplicate → starts one', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('./?opponent=tema&seed=20261213');
  const skip = page.getByRole('button', { name: /^Skip to the end of/ });
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
  for (let turn = 1; turn <= 13; turn += 1) {
    await expect(heading(page)).toHaveText(`Turn ${turn} / 13`);
    await personPlays(page);
  }
  await expect(heading(page)).toHaveText('Match over');
  const mine = Number(await page.getByTestId('final-total').textContent());
  const theirs = Number(await page.getByTestId('opponent-final-total').textContent());
  const score = mine > theirs ? '1–0' : mine < theirs ? '0–1' : '0–0–1';

  await page.goto('./'); // the page closed and opened again
  await page.getByRole('button', { name: 'Opponents' }).click();
  await expect(heading(page)).toHaveText('Opponents');
  const record = page.locator('section.card [data-row="battle.classic"]');
  await expect(record.locator('b')).toHaveText(score);
  await expect(record).toContainText(`best ${mine}`);
  await expect(page.locator('section.card [data-row="duplicate.color"]')).toContainText('no game yet');

  await page.getByRole('button', { name: 'Duplicate →' }).click();
  await expect(heading(page)).toHaveText('New game');
  await expect(page.getByRole('radio', { name: /Duplicate/ })).toBeChecked();
});
