// Step 023's gate (D-048): a solo match played to its end marks a new high score; the High scores
// screen shows its total in Solo · Classic, still after the page is opened again; Clear asks first —
// Cancel focused, Esc keeping them — and Clear empties every row. Chromium and WebKit at both sizes,
// real IndexedDB, real page loads.
import { expect, test, type Page } from '@playwright/test';

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });
const row = (page: Page, id: string) => page.locator(`[data-row="${id}"] .best`);

/** The high scores as IndexedDB holds them now. */
const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<unknown>((resolve, reject) => {
        const open = indexedDB.open('yacht-dice', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction('kept').objectStore('kept').get('scores');
          get.onsuccess = () => {
            open.result.close();
            resolve(get.result ?? null);
          };
          get.onerror = () => reject(get.error);
        };
      }),
  );

/** Roll once and write the first box open. */
async function personPlays(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Roll/ }).click();
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);
  const toCard = page.getByRole('button', { name: 'Score…' });
  if (await toCard.isVisible()) await toCard.click(); // a phone: the card is its own pane
  await card(page).locator('button[aria-pressed]').and(page.locator(':enabled')).first().click();
  await page.getByRole('button', { name: /^Score \d+ in / }).click();
}

test('a solo match’s end is a new high score; the screen keeps it after a reload; Clear asks, then empties', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('./?seed=20261213');
  for (let turn = 1; turn <= 13; turn += 1) await personPlays(page);
  await expect(heading(page)).toHaveText('Match over');
  await expect(page.getByText('New high score')).toBeVisible();
  await expect(page.getByText('Solo · Classic — your first in this row')).toBeVisible();
  const total = (await page.getByTestId('final-total').textContent())?.trim() ?? '';
  expect(Number(total)).toBeGreaterThan(0);

  await page.goto('./'); // the page closed and opened again
  await page.getByRole('button', { name: 'High scores' }).click();
  await expect(heading(page)).toHaveText('High scores');
  await expect(row(page, 'solo.classic')).toHaveText(total);
  await expect(row(page, 'battle.color')).toHaveText('—');

  const clear = page.getByRole('button', { name: 'Clear high scores' });
  const dialog = page.getByRole('dialog', { name: 'Clear high scores?' });
  await clear.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(row(page, 'solo.classic')).toHaveText(total);

  await clear.click();
  await dialog.getByRole('button', { name: 'Clear' }).click();
  await expect(dialog).toBeHidden();
  await expect(row(page, 'solo.classic')).toHaveText('—');
  await expect(clear).toBeDisabled();

  await expect.poll(() => stored(page)).toEqual({ format: 1, best: {} }); // saved behind the screen
  await page.reload();
  await page.getByRole('button', { name: 'High scores' }).click();
  await expect(row(page, 'solo.classic')).toHaveText('—');
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(heading(page)).toHaveText('Yacht Dice Game');
});

test('at 960×655 a Battle’s end with its mark keeps the Grand total above the buttons; the six rows and Clear on screen (D-039)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.endsWith('-phone'), 'the viewport is set here: once per browser engine');
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 960, height: 655 });
  await page.goto('./?rules=color&opponent=margo&seed=7'); // Color: the most lines in the breakdown
  const skip = page.getByRole('button', { name: /^Skip to the end of/ });
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
  for (let turn = 1; turn <= 17; turn += 1) await personPlays(page);
  await expect(page.getByText('New high score')).toBeVisible();
  const grand = await page.locator('.breakdown .grand').boundingBox();
  const buttons = await page.locator('.end-buttons').boundingBox();
  if (!grand || !buttons) throw new Error('no breakdown or no buttons');
  expect(grand.y + grand.height).toBeLessThanOrEqual(buttons.y);
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await sideways()).toBeLessThanOrEqual(0);

  await page.goto('./');
  await page.getByRole('button', { name: 'High scores' }).click();
  for (const box of [await page.locator('[data-row]').last().boundingBox(), await page.getByRole('button', { name: 'Clear high scores' }).boundingBox()]) {
    if (!box) throw new Error('not shown');
    expect(box.y + box.height).toBeLessThanOrEqual(655);
  }
  expect(await sideways()).toBeLessThanOrEqual(0);
});
