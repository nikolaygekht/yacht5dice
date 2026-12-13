// Step 021's gate (BUILD-PLAN §3.3, D-045): the app is a PWA — its manifest and icons served as the
// plan says; after a first visit, with the network off, it opens, an address with a match in it
// opens too (D-041), and a solo match and a Battle (the bot in its own worker) play to their end.
import { expect, test, type Page } from '@playwright/test';

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('group', { name: 'Scorecard' });

/** A PNG's width and height, from its IHDR chunk. */
const pngSize = (bytes: Buffer) => [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];

/** The person's fixed policy: roll once, write the first box open; a bot's turns skipped (D-028). */
async function playToEnd(page: Page, rounds: number): Promise<void> {
  for (let turn = 1; turn <= rounds; turn += 1) {
    await expect(heading(page)).toHaveText(`Turn ${turn} / ${rounds}`);
    await page.getByRole('button', { name: /^Roll/ }).click();
    await expect(page.getByRole('button', { name: /^Die/ })).toHaveCount(5);
    const toCard = page.getByRole('button', { name: 'Score…' });
    if (await toCard.isVisible()) await toCard.click();
    await card(page).locator('button[aria-pressed]').and(page.locator(':enabled')).first().click();
    await page.getByRole('button', { name: /^Score \d+ in / }).click();
  }
  await expect(heading(page)).toHaveText('Match over');
}

test('the manifest: name, start, scope, standalone, the icons of their sizes', async ({ page, request }) => {
  await page.goto('./');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const url = new URL(href as string, page.url());
  const response = await request.get(url.href);
  expect(response.ok()).toBe(true);
  const manifest = (await response.json()) as {
    name: string;
    short_name: string;
    start_url: string;
    scope: string;
    display: string;
    icons: { src: string; sizes: string; purpose?: string }[];
  };
  expect(manifest).toMatchObject({ name: 'Yacht Dice Game', short_name: 'Yacht Dice', start_url: './', scope: './', display: 'standalone' });
  const wanted = [
    ['192x192', 'any'],
    ['512x512', 'any'],
    ['512x512', 'maskable'],
  ];
  for (const [sizes, purpose] of wanted) {
    const icon = manifest.icons.find((i) => i.sizes === sizes && (i.purpose ?? 'any') === purpose);
    expect(icon, `${sizes} ${purpose}`).toBeTruthy();
    const png = await request.get(new URL(icon?.src as string, url).href);
    expect(pngSize(await png.body())).toEqual((sizes as string).split('x').map(Number));
  }
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect(pngSize(await (await request.get(new URL(apple as string, page.url()).href)).body())).toEqual([180, 180]);
});

test('after a first visit it plays offline: the menu, an address with a match, a solo match and a Battle', async ({ page, context }) => {
  test.setTimeout(180_000);
  const failed: string[] = [];
  page.on('requestfailed', (r) => failed.push(r.url()));
  /** The menu shown and its fonts in: a reload before that cancels them, and they would count as failed. */
  const settled = async (): Promise<void> => {
    await expect(heading(page)).toHaveText('Yacht Dice Game');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
  };
  await page.goto('./');
  await settled();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload(); // now the worker controls the page
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  await settled();

  await context.setOffline(true);
  await page.reload();
  await expect(heading(page)).toHaveText('Yacht Dice Game');
  expect(await page.evaluate(() => document.fonts.load('700 16px Unbounded').then((f) => f.length))).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'New game' }).click();
  await page.getByRole('radio', { name: 'Free game' }).check({ force: true });
  await page.getByRole('button', { name: /^Start/ }).locator('visible=true').click();
  await playToEnd(page, 13);

  // an address naming a match (D-041), first opened offline: the navigation fallback serves the app
  const skip = page.getByRole('button', { name: /^Skip to the end of/ });
  await page.addLocatorHandler(skip, async () => {
    await skip.click();
  });
  await page.goto('./?opponent=margo&seed=7');
  await expect(page.getByText('Battle · Classic').first()).toBeVisible();
  await playToEnd(page, 13);
  await expect(page.getByText(/^(You win|Margo wins|A draw)$/)).toBeVisible();
  expect(page.workers()).toHaveLength(1); // the bot decided in its own worker, from the cache (D-030)
  expect(failed).toEqual([]);
});

for (const size of [{ width: 390, height: 844 }, { width: 960, height: 655 }]) {
  test(`at ${size.width}×${size.height} the menu with Install fits: nothing sideways, the item on screen (D-045)`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith('-phone') && size.width > 390, 'the phone project is 390 wide');
    test.skip(testInfo.project.name.endsWith('-desktop') && size.width === 390, 'the phone size is the phone project’s');
    await page.setViewportSize(size);
    await page.goto('./');
    await expect(heading(page)).toHaveText('Yacht Dice Game');
    // the browser's offer, as Chrome raises it (a test browser never does)
    await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt')));
    const install = page.getByRole('button', { name: /^Install the game/ });
    await expect(install).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    const box = await install.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= size.width).toBe(true);
  });
}
