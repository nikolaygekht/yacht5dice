import { expect, test, type Page } from '@playwright/test';

// Step 015's gate: from a bare address, the menus lead to a match and back (D-041, P-4) — solo and in
// a Battle, to the match's end; a match left by Menu and by Esc, the question answered both ways; the
// new game usable at the smallest full screen and just below it (D-039). The totals are checked as
// invariants, never numbers pasted from a run (DEV_APPROACH §4).

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });
const boxRows = (page: Page) => card(page).locator('button[aria-pressed]');
const visible = (page: Page, name: RegExp | string) => page.getByRole('button', { name }).locator('visible=true');
const choose = (page: Page, name: RegExp | string) => page.getByRole('radio', { name }).check({ force: true }); // the label is the card
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Leave the match?' });

/** The person's fixed policy: roll once, write the first box open (a bot's turns: skipBotTurns). */
async function playToEnd(page: Page, rounds: number): Promise<void> {
  for (let turn = 1; turn <= rounds; turn += 1) {
    await expect(heading(page)).toHaveText(`Turn ${turn} / ${rounds}`);
    await page.getByRole('button', { name: /^Roll/ }).click();
    await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);
    const toCard = page.getByRole('button', { name: 'Score…' });
    if (await toCard.isVisible()) await toCard.click(); // a phone: the card is its own pane (P-1)
    await boxRows(page).and(page.locator(':enabled')).first().click();
    await page.getByRole('button', { name: /^Score \d+ in / }).click();
  }
  await expect(heading(page)).toHaveText('Match over');
}

/** Each bot turn is skipped as soon as it shows (D-028: a tap skips to its end). */
async function skipBotTurns(page: Page): Promise<void> {
  const skip = page.getByRole('button', { name: /^Skip to the end of/ });
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
}

test('a bare address opens the main menu; a solo Color match plays to its end and Menu goes back', async ({ page }) => {
  await page.goto('./');
  await expect(heading(page)).toHaveText('Yacht Dice Game');
  await expect(page.getByRole('button', { name: 'Settings — soon' })).toBeDisabled();

  await page.getByRole('button', { name: 'New game' }).click();
  await choose(page, 'Free game');
  await choose(page, 'Color');
  await visible(page, /^Start/).click();

  await expect(page.getByText('Free game · Color').first()).toBeVisible();
  await playToEnd(page, 17);
  await expect(boxRows(page)).toHaveCount(17);
  await expect(page.getByTestId('grand-total')).toHaveText((await page.getByTestId('final-total').textContent()) ?? '');

  await visible(page, 'Menu').last().click(); // at the end: straight back, no question
  await expect(dialog(page)).toBeHidden();
  await expect(heading(page)).toHaveText('Yacht Dice Game');
});

test('a Battle against Margo, Classic, chosen in the menus, plays to its end', async ({ page }) => {
  await skipBotTurns(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'New game' }).click();
  await choose(page, 'Battle');
  await choose(page, 'Classic');
  const next = page.getByRole('button', { name: 'Choose opponent →' });
  if (await next.isVisible()) await next.click(); // a phone: the opponent is its own step (P-4)
  await choose(page, /Margo/);
  await visible(page, /^Start/).click();

  await expect(page.getByText('Battle · Classic').first()).toBeVisible();
  await playToEnd(page, 13);
  await expect(page.getByText(/^(You win|Margo wins|A draw)$/)).toBeVisible();
});

test('Menu mid-match asks; Stay keeps the match, Leave goes to the menu', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'New game' }).click();
  await choose(page, 'Free game');
  await visible(page, /^Start/).click();
  await page.getByRole('button', { name: /^Roll/ }).click();
  const dice = await page.getByRole('button', { name: /^Die/ }).allTextContents();

  await page.getByRole('button', { name: 'Menu' }).first().click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByRole('button', { name: 'Stay' })).toBeFocused();
  await dialog(page).getByRole('button', { name: 'Stay' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(heading(page)).toHaveText('Turn 1 / 13');
  expect(await page.getByRole('button', { name: /^Die/ }).allTextContents()).toEqual(dice);

  await page.getByRole('button', { name: 'Menu' }).first().click();
  await dialog(page).getByRole('button', { name: 'Leave' }).click();
  await expect(heading(page)).toHaveText('Yacht Dice Game');
});

test('on full screen Esc asks; Esc again and Enter stay, Shift+Tab then Enter leaves', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.endsWith('-phone'), 'the keyboard is for full screen');
  await page.goto('./?opponent=margo');
  await page.keyboard.press('Enter'); // roll
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);

  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter'); // Stay has the focus
  await expect(dialog(page)).toBeHidden();
  await expect(heading(page)).toHaveText('Turn 1 / 13');

  await page.keyboard.press('Escape');
  await page.keyboard.press('Shift+Tab'); // from Stay back to Leave
  await expect(dialog(page).getByRole('button', { name: 'Leave' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('Yacht Dice Game');
});

for (const width of [960, 959]) {
  test(`at ${width}×655 the menu and the new game fit and the game can be started (D-039)`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('-phone'), 'the viewport is set here: once per browser engine');
    await page.setViewportSize({ width, height: 655 });
    await page.goto('./');
    const menuSideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(menuSideways).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'New game' }).click();
    const next = page.getByRole('button', { name: 'Choose opponent →' });
    if (await next.isVisible()) await next.click();
    await choose(page, /Margo/);
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sideways).toBeLessThanOrEqual(0);
    await visible(page, /^Start/).click();
    await expect(heading(page)).toHaveText('Turn 1 / 13');
  });
}

/** Tabs until the match's Menu button has the focus, as a keyboard user would reach it. */
async function tabToMenu(page: Page): Promise<void> {
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Menu')) return;
  }
  throw new Error('Tab never reached Menu');
}

test('Tab to Menu, then Enter, opens the question — before the first roll and with a box chosen; nothing else moves (D-044)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.endsWith('-phone'), 'the keyboard is for full screen');
  await page.goto('./?opponent=margo&seed=7');

  await tabToMenu(page);
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(0); // no roll was spent
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();

  await page.locator('body').click({ position: { x: 5, y: 5 } }); // the focus back to the page, by pointer
  await page.keyboard.press('Enter'); // roll: a pointer's focus leaves the game's keys working
  await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);
  await page.keyboard.press('ArrowDown'); // into the card, a box chosen
  const dice = await page.getByRole('button', { name: /^Die/ }).allTextContents();
  const card = await page.getByRole('group', { name: 'Scorecard' }).textContent();
  await tabToMenu(page);
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
  expect(await page.getByRole('button', { name: /^Die/ }).allTextContents()).toEqual(dice);
  expect(await page.getByRole('group', { name: 'Scorecard' }).textContent()).toBe(card);
});
