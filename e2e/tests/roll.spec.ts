// The roll with motion on (D-059, UI.md §4), in Chromium and WebKit at both sizes: the rolled dice
// really animate and land, the result withheld meanwhile and the keys dropped; a held die does not
// move; a second roll moves again; a bot's dice tumble too; at 960×655 the tumble flashes no
// scrollbar. Asserted on the tray's data-landing and the dice's running animations, not on sleeps.
import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'no-preference' });

const tray = (page: Page) => page.locator('.tray').first();
const dice = (page: Page) => page.getByRole('button', { name: /^Die/ });
const rollButton = (page: Page) => page.getByRole('button', { name: /^(Roll|Rolling)/ });
/** Which of the five dice tumble now: a CSS animation running — not the transition raising a held die. */
const moving = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.tray .die')].map((d) => d.getAnimations().some((a) => a instanceof CSSAnimation && a.playState === 'running')),
  );

test('a roll tumbles and lands; meanwhile the result is withheld and the keys do nothing', async ({ page }) => {
  await page.goto('./?rules=classic&seed=20261214');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Turn 1 / 13');
  await rollButton(page).click();
  await expect(tray(page)).toHaveAttribute('data-landing', 'true');
  await expect(rollButton(page)).toHaveText('Rolling…');
  expect(await moving(page)).toEqual([true, true, true, true, true]);
  await expect(page.getByText(/^\+\d+$/)).toHaveCount(0); // no "+N" on the card yet
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(tray(page)).not.toHaveAttribute('data-landing');
  expect(await moving(page)).toEqual([false, false, false, false, false]);
  await expect(page.getByText('Roll 1 of 3')).toBeVisible(); // Enter made no second roll
  await expect(dice(page).first()).toHaveAttribute('aria-pressed', 'false'); // Space held nothing
});

test('a held die stays still; a second roll tumbles the others again', async ({ page }) => {
  await page.goto('./?rules=classic&seed=20261214');
  await rollButton(page).click();
  await expect(tray(page)).not.toHaveAttribute('data-landing');
  await dice(page).first().click();
  await rollButton(page).click();
  await expect(tray(page)).toHaveAttribute('data-landing', 'true');
  expect(await moving(page)).toEqual([false, true, true, true, true]);
  await expect(tray(page)).not.toHaveAttribute('data-landing');
  await expect(page.getByText('Roll 2 of 3')).toBeVisible();
});

test('a bot’s dice tumble too, at its pace', async ({ page }) => {
  await page.goto('./?rules=classic&opponent=margo&seed=20261214');
  await rollButton(page).click();
  await expect(tray(page)).not.toHaveAttribute('data-landing');
  const phone = (page.viewportSize()?.width ?? 0) < 960;
  if (phone) await page.getByRole('button', { name: 'Score…' }).click();
  await page.getByRole('group', { name: 'Scorecard' }).locator('button[aria-pressed]').filter({ hasText: /\+/ }).first().click();
  await page.getByRole('button', { name: /^Score \d+ in / }).first().click();
  // Margo's first roll: her dice in the air
  await expect(page.locator('.tray .die[data-airborne]').first()).toBeVisible({ timeout: 10_000 });
  expect((await moving(page)).some(Boolean)).toBe(true);
});

test('at 960×655 the tumble flashes no scrollbar', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 655 });
  await page.goto('./?rules=classic&seed=20261214');
  const size = () => page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
  const before = await size();
  await rollButton(page).click();
  await expect(tray(page)).toHaveAttribute('data-landing', 'true');
  const during: number[][] = [];
  for (let i = 0; i < 6; i += 1) {
    during.push(await size());
    await page.waitForTimeout(80);
  }
  expect(during.every(([w]) => w === before[0])).toBe(true);
  expect(during.every(([, h]) => h === before[1])).toBe(true);
});
