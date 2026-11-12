import { expect, test } from '@playwright/test';

test('the start screen shows the game name', async ({ page }) => {
  await page.goto('./');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Yacht Dice Game');
  await expect(page).toHaveTitle('Yacht Dice Game');
});

test('the engine runs in the page', async ({ page }) => {
  await page.goto('./');

  await expect(page.locator('main')).toHaveAttribute('data-engine-version', '0.1.0');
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
