// Step 027's gate (D-052, D-053): Rules from the main menu — Classic's card with an example on dice
// for every box, Color adding its boxes; nothing sideways at the smallest full screen. Chromium and
// WebKit at both sizes.
import { expect, test, type Page } from '@playwright/test';

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

test('Rules: Classic’s 13 boxes with their examples; Color adds Red Flush; Menu goes back', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Rules' }).click();
  await expect(heading(page)).toHaveText('Rules');
  await expect(page.locator('[data-box]')).toHaveCount(13);
  await expect(page.locator('[data-box="fullHouse"]')).toContainText('= 25');
  await expect(page.locator('[data-box="fullHouse"]').getByRole('img')).toHaveAttribute('aria-label', 'Example: 3, 3, 3, 6, 6');
  await expect(page.getByText('Sixes 30')).toBeVisible();

  await page.getByRole('radio', { name: 'Color' }).click();
  await expect(page.locator('[data-box]')).toHaveCount(17);
  await expect(page.locator('[data-box="redFlush"]')).toContainText('= 35');

  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(heading(page)).toHaveText('Yacht Dice Game');
});

test('at 960×655 the Rules screen has nothing sideways (D-039)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.endsWith('-phone'), 'the viewport is set here: once per browser engine');
  await page.setViewportSize({ width: 960, height: 655 });
  await page.goto('./');
  await page.getByRole('button', { name: 'Rules' }).click();
  await page.getByRole('radio', { name: 'Color' }).click();
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sideways).toBeLessThanOrEqual(0);
});
