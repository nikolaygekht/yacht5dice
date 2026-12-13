import { expect, test, type Page } from '@playwright/test';

// Step 010's gate: a person plays a whole match alone, in both rule sets, in every engine and at
// both reference sizes (D-002, D-008); and on full screen by keyboard alone (D-026). The totals are
// checked as invariants — never a number pasted from a run (DEV_APPROACH §4).

const RULES = [
  { rules: 'classic', rounds: 13 },
  { rules: 'color', rounds: 17 },
] as const;

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });
const boxRows = (page: Page) => card(page).locator('button[aria-pressed]');

/** The last number in a row's text, or 0 for "—". */
const valueOf = (text: string): number => Number(/(\d+)\s*$/.exec(text.trim())?.[1] ?? 0);

/** The card's own sum: every box written, plus the bonus rows — must equal its grand total. */
async function expectCardAddsUp(page: Page): Promise<void> {
  const boxes = await boxRows(page).allTextContents();
  const bonuses = await card(page)
    .getByText(/^(Upper bonus|Yacht bonus|Color Yacht bonus)$/)
    .evaluateAll((labels) => labels.map((l) => l.parentElement?.textContent ?? ''));
  const sum = [...boxes, ...bonuses].reduce((total, text) => total + valueOf(text), 0);
  await expect(page.getByTestId('grand-total')).toHaveText(String(sum));
}

for (const { rules, rounds } of RULES) {
  test(`a ${rules} match plays to its end by pointer`, async ({ page }) => {
    await page.goto(`./?rules=${rules}&seed=20261124`);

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
    await expect(boxRows(page)).toHaveCount(rounds);
    const final = await page.getByTestId('final-total').textContent();
    await expect(page.getByTestId('grand-total')).toHaveText(final ?? '');
    await expectCardAddsUp(page);

    await page.getByRole('button', { name: /^Play again/ }).click();
    await expect(heading(page)).toHaveText(`Turn 1 / ${rounds}`);
    await expect(page.getByTestId('grand-total')).toHaveText('0');
  });
}

test('on full screen a Color match plays to its end by keyboard alone (D-026, D-025)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.endsWith('-phone'), 'the keyboard is for full screen');
  await page.goto('./?rules=color&seed=20261124');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Turn 1 / 17'); // mounted: the kept match is read first (D-047)
  const dice = page.getByRole('button', { name: /^Die/ });

  // The first turn uses every key: hold and release, move, roll again, down to the card and back.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(dice.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await expect(dice.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /^Roll/ })).toHaveText('Roll · 1 left');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(boxRows(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(boxRows(page).nth(0)).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  for (let turn = 2; turn <= 17; turn += 1) {
    await expect(heading(page)).toHaveText(`Turn ${turn} / 17`);
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
  }

  await expect(heading(page)).toHaveText('Match over');
  await expectCardAddsUp(page);
  await page.keyboard.press('Enter');
  await expect(heading(page)).toHaveText('Turn 1 / 17');
});

test('in a window lower than the card, the keyboard keeps the chosen box in sight (D-026)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.endsWith('-phone'), 'the keyboard is for full screen');
  await page.setViewportSize({ width: 1440, height: 640 });
  await page.goto('./?rules=color&seed=20261124');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Turn 1 / 17');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');

  const rows = boxRows(page);
  const last = rows.last();
  await expect(last).not.toBeInViewport();
  for (let i = 1; i < 17; i += 1) await page.keyboard.press('ArrowDown');
  await expect(last).toHaveAttribute('aria-pressed', 'true');
  await expect(last).toBeInViewport();

  for (let i = 1; i < 17; i += 1) await page.keyboard.press('ArrowUp');
  await expect(rows.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(rows.first()).toBeInViewport();
});
