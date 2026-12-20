import { expect, test, type Locator, type Page } from '@playwright/test';

// Step 014's gate: the full screen scales down to 960 px wide and a phone's column, centred, takes
// over below it (D-039). The smallest full screen is where it breaks, so that is where it is
// measured; 655 px high is the window the user found the bug in (978×655). The bounds are D-039's
// arithmetic: at 960 px the middle column is 312 px and a die 92/592 of it, 48.5 px; the phone's
// column is at most 560 px. The rest are invariants.

const SMALLEST = { width: 960, height: 655 };
const MIN_DIE = 48;
const PHONE_COLUMN = 560;

const once = (name: string) => test.skip(name.endsWith('-phone'), 'the viewport is set here: once per browser engine');

const tray = (page: Page) => page.locator('.tray');
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });

async function expectDiceFit(page: Page, dice: Locator): Promise<void> {
  await expect(dice).toHaveCount(5);
  const box = await tray(page).boundingBox();
  if (box === null) throw new Error('no tray');
  const boxes = await dice.evaluateAll((all) =>
    all.map((d) => {
      const r = d.getBoundingClientRect();
      return { left: r.left, right: r.right, width: r.width, height: r.height };
    }),
  );
  let previousRight = -Infinity;
  for (const [i, die] of boxes.entries()) {
    expect(die.width, `die ${i + 1} wide enough`).toBeGreaterThanOrEqual(MIN_DIE);
    expect(Math.abs(die.width - die.height), `die ${i + 1} square`).toBeLessThan(1);
    expect(die.left, `die ${i + 1} inside the tray`).toBeGreaterThanOrEqual(box.x);
    expect(die.right, `die ${i + 1} inside the tray`).toBeLessThanOrEqual(box.x + box.width);
    expect(die.left, `die ${i + 1} apart from the one before`).toBeGreaterThan(previousRight);
    previousRight = die.right;
  }
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe('at 960×655, the smallest full screen', () => {
  test.use({ viewport: SMALLEST });

  test('the dice keep their shape and the card stays beside them', async ({ page }, testInfo) => {
    once(testInfo.project.name);
    await page.goto('./?opponent=margo&seed=20261211');

    await expectDiceFit(page, tray(page).locator('.empty'));
    await expect(card(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Score…' })).toBeHidden();
    await expectNoSidewaysScroll(page);

    await page.getByRole('button', { name: /^Roll/ }).click();
    await expectDiceFit(page, page.getByRole('button', { name: /^Die/ }));
    await expectNoSidewaysScroll(page);
  });
});

test.describe('at 959×655, just below it', () => {
  test.use({ viewport: { width: SMALLEST.width - 1, height: SMALLEST.height } });

  test('the phone layout is shown, in a centred column', async ({ page }, testInfo) => {
    once(testInfo.project.name);
    await page.goto('./?opponent=margo&seed=20261211');
    await page.getByRole('button', { name: /^Roll/ }).click();
    await expect(page.getByRole('button', { name: 'Score…' })).toBeVisible();
    await expect(card(page)).toBeHidden();
    await expectNoSidewaysScroll(page);

    const column = await page.locator('.match').boundingBox();
    if (column === null) throw new Error('no match screen');
    const width = page.viewportSize()?.width ?? 0;
    expect(column.width).toBeLessThanOrEqual(PHONE_COLUMN);
    expect(Math.abs(column.x - (width - column.x - column.width))).toBeLessThan(1);
  });
});

// Step 024 (D-049): the user's window, 315 CSS px high — and one a little higher. The middle column
// does not fit: its row grows and the page scrolls; nothing lies on the dice, and the card reaches the
// bottom of the page beside them. One button under the dice: Roll, Score while a box is chosen.
for (const height of [315, 560]) {
  test.describe(`at 1400×${height}, a window lower than the middle column`, () => {
    test.use({ viewport: { width: 1400, height } });

    test('the button stays under the dice, the card reaches the bottom; Roll becomes Score while a box is chosen', async ({ page }, testInfo) => {
      once(testInfo.project.name);
      await page.goto('./?opponent=tema&seed=20261211');
      await page.getByRole('button', { name: /^Roll/ }).click();
      await expectDiceFit(page, page.getByRole('button', { name: /^Die/ }));
      const button = page.locator('.tray .roll');
      const dice = await page.getByRole('button', { name: /^Die/ }).evaluateAll((all) => Math.max(...all.map((d) => d.getBoundingClientRect().bottom)));
      const under = await button.boundingBox();
      if (!under) throw new Error('no button');
      expect(under.y, 'the button below the dice').toBeGreaterThanOrEqual(dice);
      const bottoms = await page.evaluate(() => ['.tray', '.main', '.card-pane'].map((s) => document.querySelector(s)?.getBoundingClientRect().bottom ?? 0));
      const [trayBottom = 0, mainBottom = 0, cardBottom = 0] = bottoms;
      expect(trayBottom, 'the tray inside its column, not spilling below it').toBeLessThanOrEqual(mainBottom + 0.5);
      expect(cardBottom, 'the card as low as the tray').toBeGreaterThanOrEqual(trayBottom);
      await expectNoSidewaysScroll(page);

      await card(page).getByRole('button', { name: /^Chance/ }).click();
      await expect(button).toHaveText(/^Score \d+ in Chance/);
      await card(page).getByRole('button', { name: /^Chance/ }).click(); // tapped again: unchosen
      await expect(button).toHaveText('Roll · 2 left');
    });
  });
}

// Step 032's gate: every opponent's name whole beside a three-digit total — in its panel and in the
// card's head (D-062). The sketches were drawn with "Lenny" and a narrow total; the names that did not
// fit ran under the total on a phone and were cut in the head. The total is set to "888": the digits
// are tabular, so it is as wide as any three-digit total, and Color's best is in the hundreds. The
// name's ink is measured with a Range, not its box: a shrunk box says nothing of the text spilling out.
const OPPONENTS = ['tema', 'zina', 'lekha', 'iris', 'fedor', 'margo', 'magistr'] as const;

for (const opponent of OPPONENTS) {
  test(`${opponent}: the name whole in the panel and the card's head, beside a three-digit total`, async ({ page }, testInfo) => {
    const phone = testInfo.project.name.includes('-phone');
    await page.goto(`./?rules=color&opponent=${opponent}&seed=1`);
    await page.getByRole('button', { name: /^Roll/ }).click();

    const panel = await page.getByTestId('opponent-total').evaluate((total) => {
      total.textContent = '888';
      const panel = total.closest('.panel') as HTMLElement;
      const name = [...panel.querySelectorAll<HTMLElement>('.name')].find((n) => n.getClientRects().length > 0) as HTMLElement;
      const range = document.createRange();
      range.selectNodeContents(name);
      const ink = range.getBoundingClientRect();
      const box = name.getBoundingClientRect();
      const t = total.getBoundingClientRect();
      const beside = ink.bottom > t.top && ink.top < t.bottom;
      return { name: name.textContent, whole: ink.right <= box.right + 0.5, clear: !beside || ink.right <= t.left };
    });
    expect(panel.whole, `${panel.name} whole in its box`).toBe(true);
    expect(panel.clear, `${panel.name} clear of the total`).toBe(true);
    if (phone) {
      // Side by side, the two panels' totals in line.
      const top = (id: string) => page.getByTestId(id).evaluate((t) => t.getBoundingClientRect().top);
      expect(Math.abs((await top('player-total')) - (await top('opponent-total'))), 'the totals in line').toBeLessThanOrEqual(1);
    }

    if (phone) await page.getByRole('button', { name: 'Score…' }).click();
    const head = card(page).locator('.head .col').last();
    await expect(head).toBeVisible();
    const cut = await head.evaluate((col) => col.scrollWidth > col.clientWidth);
    expect(cut, `${await head.innerText()} uncut in the card's head`).toBe(false);
  });
}
