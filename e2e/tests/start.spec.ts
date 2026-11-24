import { expect, test } from '@playwright/test';

test('the page opens on a Classic match, titled with the game name', async ({ page }) => {
  await page.goto('./');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Turn 1 / 13');
  await expect(page).toHaveTitle('Yacht Dice Game');
});

test('the engine runs in the page', async ({ page }) => {
  await page.goto('./');

  await expect(page.locator('[data-engine-version]')).toHaveAttribute('data-engine-version', '0.1.0');
});

test('the page loads with no failed request and no error', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('requestfailed', (request) => problems.push(`failed: ${request.url()}`));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()}: ${response.url()}`);
  });

  await page.goto('./');
  await page.waitForLoadState('networkidle');

  expect(problems).toEqual([]);
});
