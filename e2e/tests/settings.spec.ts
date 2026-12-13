// Step 026's gate (D-051): Fast set in Settings — the same bot turn (same seed, same move before it)
// takes well under Normal's time, and Fast is still set after the page is opened again; "+N" off —
// the card's open boxes show no number. Chromium and WebKit at both sizes, real IndexedDB, real time.
import { expect, test, type Page } from '@playwright/test';

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });

/** Roll once and write the first box open; the time until the person may roll again — the bot's turn. */
async function personPlaysThenBot(page: Page): Promise<number> {
  await page.getByRole('button', { name: /^Roll/ }).click();
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);
  const toCard = page.getByRole('button', { name: 'Score…' });
  if (await toCard.isVisible()) await toCard.click(); // a phone: the card is its own pane
  await card(page).locator('button[aria-pressed]').and(page.locator(':enabled')).first().click();
  const start = Date.now();
  await page.getByRole('button', { name: /^Score \d+ in / }).click();
  await expect(heading(page)).toHaveText('Turn 2 / 13', { timeout: 20_000 });
  await expect(page.getByRole('button', { name: /^Roll/ })).toBeVisible({ timeout: 20_000 });
  return Date.now() - start;
}

/** The settings as IndexedDB holds them now: a change is saved behind the screen. */
const stored = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<unknown>((resolve, reject) => {
        const open = indexedDB.open('yacht-dice', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction('kept').objectStore('kept').get('settings');
          get.onsuccess = () => {
            open.result.close();
            resolve((get.result as { values?: unknown } | undefined)?.values ?? null);
          };
          get.onerror = () => reject(get.error);
        };
      }),
  );

async function openSettings(page: Page): Promise<void> {
  await page.goto('./');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(heading(page)).toHaveText('Settings');
}

test('Fast: the same bot turn well under Normal’s time, and still Fast after a reload', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('./?opponent=tema&seed=20261213');
  const normal = await personPlaysThenBot(page);

  await openSettings(page);
  await page.getByRole('radio', { name: 'Fast' }).click();
  await expect.poll(() => stored(page)).toMatchObject({ pace: 'fast' });
  await page.goto('./?opponent=tema&seed=20261213'); // the same match again: the same moves
  const fast = await personPlaysThenBot(page);
  expect(fast, `Fast ${fast} ms against Normal ${normal} ms`).toBeLessThan(normal * 0.75);

  await openSettings(page);
  await expect(page.getByRole('radio', { name: 'Fast' })).toHaveAttribute('aria-checked', 'true');
});

test('"+N" off: the card’s open boxes show no number', async ({ page }) => {
  await openSettings(page);
  await page.getByRole('switch', { name: /What each box would score/ }).click();
  await expect.poll(() => stored(page)).toMatchObject({ boxHints: false });
  await page.goto('./?seed=7');
  await page.getByRole('button', { name: /^Roll/ }).click();
  const toCard = page.getByRole('button', { name: 'Score…' });
  if (await toCard.isVisible()) await toCard.click();
  await expect(card(page).locator('.value.gain')).toHaveCount(0);
  await expect(card(page).locator('button[aria-pressed]:enabled [data-seat="0"]').first()).toHaveText('');
});
