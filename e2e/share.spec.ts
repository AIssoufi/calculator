import { expect, test, type Page } from '@playwright/test';
import {
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  HISTORY_STORAGE_KEY,
  LANDSCAPE_VIEWPORT,
  LAPTOP_WINDOW_VIEWPORTS,
  NARROW_VIEWPORTS,
  SHARED_CARD_NAME,
  SHARED_VAT_ADDRESS,
  SMALL_PHONE_VIEWPORT,
  VIEWPORTS
} from './constants';
import { getBox, overlap } from './utils';

// This spec opens calculations received by link (`SharedCard` guideline, Shared mockup): the card
// above the body, the calculation on the screen, ready to go on, « Garder dans mon historique »,
// « Fermer », and the toast of a link that cannot be read. The share code loads on demand.

/** The chunk of the card of a shared calculation, which the build names after its component. */
const SHARED_CHUNK_PATTERN = /\/assets\/SharedCard-[^/]+\.js$/;

/** Text of the calculation of the Share mockup in the card, its thin spaces read as spaces. */
const VAT_CALCULATION_TEXT = '1 250 × 12 % = 150';

/** Text of the expression of the Share mockup on the screen. */
const VAT_EXPRESSION_TEXT = '1 250 × 12 % =';

/** Note of the calculation of the Share mockup. */
const VAT_NOTE = 'TVA facture Dupont';

/** Toast of a link whose calculation cannot be read. */
const INCOMPLETE_LINK_TOAST = 'Ce lien de calcul est incomplet';

/** Tells whether a window is wider than high, as a phone in landscape. */
const isLandscape = ({ width, height }: { width: number; height: number }) => width > height;

/** Parameters of {@link openSharedLink}. */
interface OpenSharedLinkParams {
  /** Page of the test. */
  page: Page;
  /** Address of the link. @default SHARED_VAT_ADDRESS */
  address?: string;
}

/** Opens a link of a shared calculation and waits until its card shows. */
const openSharedLink = async ({ page, address = SHARED_VAT_ADDRESS }: OpenSharedLinkParams) => {
  await page.goto(address);

  const card = page.getByRole('region', { name: SHARED_CARD_NAME });

  await expect(card).toBeVisible();

  return card;
};

test.describe('on a phone', () => {
  test.use({ viewport: VIEWPORTS[0] });

  test('shows the shared calculation in its card and on the screen, ready to go on', async ({
    page
  }) => {
    const card = await openSharedLink({ page });
    const body = page.getByRole('region', { name: CALCULATOR_NAME });

    await expect(card).toContainText('Calcul partagé avec vous');
    await expect(card).toContainText(VAT_CALCULATION_TEXT);
    await expect(card).toContainText(VAT_NOTE);
    await expect(body.getByRole('status')).toHaveText('150');
    await expect(body.locator('.e-screen__expr')).toHaveText(VAT_EXPRESSION_TEXT);
    expect(new URL(page.url()).search, 'the address without the link').toBe('');

    await page.keyboard.type('+5=');

    await expect(body.getByRole('status')).toHaveText('155');
  });

  test('computes the result again, whatever result the link gives', async ({ page }) => {
    const card = await openSharedLink({ page, address: '/?c=2x3&r=999' });

    await expect(card).toContainText('2 × 3 = 6');
    await expect(
      page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
    ).toHaveText('6');
  });

  test('closes with « Fermer », adds nothing, and gives the focus to =', async ({ page }) => {
    const card = await openSharedLink({ page });

    await card.getByRole('button', { name: 'Fermer' }).click();

    await expect(card).toBeHidden();
    await expect(page.getByRole('button', { name: 'Égal' })).toBeFocused();
    expect(
      await page.evaluate(key => localStorage.getItem(key) ?? '', HISTORY_STORAGE_KEY)
    ).not.toContain('Dupont');
  });

  test('opens an empty calculator again on a reload, the link being out of the address', async ({
    page
  }) => {
    await openSharedLink({ page });
    await page.reload();

    await expect(
      page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
    ).toHaveText('0');
    await expect(page.getByRole('region', { name: SHARED_CARD_NAME })).toHaveCount(0);
  });

  for (const [problem, address] of [
    ['an unknown operator', '/?c=1250*12'],
    ['a division by zero', '/?c=1/0'],
    ['an empty calculation', '/?c=']
  ]) {
    test(`rejects ${problem}: « Ce lien de calcul est incomplet », an empty calculator`, async ({
      page
    }) => {
      await page.goto(address);

      await expect(page.locator('.e-toast')).toHaveText(INCOMPLETE_LINK_TOAST);
      await expect(page.getByRole('region', { name: SHARED_CARD_NAME })).toHaveCount(0);
      await expect(
        page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
      ).toHaveText('0');
      expect(new URL(page.url()).search, 'the address without the link').toBe('');
    });
  }

  test('loads the share code only for a link', async ({ page }) => {
    const chunkRequests: string[] = [];

    page.on('request', request => {
      if (SHARED_CHUNK_PATTERN.test(new URL(request.url()).pathname)) {
        chunkRequests.push(request.url());
      }
    });
    await page.goto('/');
    await expect(
      page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
    ).toBeVisible();

    expect(chunkRequests, 'the share code without a link').toEqual([]);

    await openSharedLink({ page });

    expect(chunkRequests.length, 'the share code with a link').toBeGreaterThan(0);
  });

  test('shows nothing when the card fails to load, and keeps the link for a reload', async ({
    page
  }) => {
    const result = page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status');
    const chunkFailure = page.waitForEvent('requestfailed', request =>
      SHARED_CHUNK_PATTERN.test(new URL(request.url()).pathname)
    );

    await page.route(SHARED_CHUNK_PATTERN, route => route.abort());
    await page.goto(SHARED_VAT_ADDRESS);
    await chunkFailure;

    await expect(page.getByRole('region', { name: SHARED_CARD_NAME })).toHaveCount(0);
    await expect(result).toHaveText('0');
    expect(new URL(page.url()).search).toBe('?c=1250x12%25&n=TVA+facture+Dupont');

    await page.keyboard.type('12+3=');

    await expect(result).toHaveText('15');
  });
});

test.describe('on the desktop of the captures', () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test('keeps the calculation and its note with « Garder dans mon historique »', async ({
    page
  }) => {
    const card = await openSharedLink({ page });
    const history = page.getByRole('complementary', { name: 'Historique' });

    await card.getByRole('button', { name: 'Garder dans mon historique' }).click();

    await expect(card).toBeHidden();
    await expect(history.getByRole('listitem').filter({ hasText: VAT_NOTE })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Égal' })).toBeFocused();

    await page.reload();

    await expect(history.getByRole('listitem').filter({ hasText: VAT_NOTE })).toHaveCount(1);
  });
});

// In landscape, the card makes the column of the screen longer, and the keys keep their place.
for (const viewport of [LANDSCAPE_VIEWPORT, ...NARROW_VIEWPORTS.filter(isLandscape)]) {
  test.describe(`in landscape at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('keeps the keys where they are without a card', async ({ page }) => {
      const keys = page.locator('.e-key');

      await page.goto('/');
      const withoutCard = [await getBox(keys.first()), await getBox(keys.last())];

      await openSharedLink({ page });

      expect([await getBox(keys.first()), await getBox(keys.last())]).toEqual(withoutCard);
    });
  });
}

// The card above the body, never over a key or the screen, inside the window, at every size of
// the layout tests: the Shared mockup draws only the phone (journal J104, question Q56).
for (const viewport of [
  ...VIEWPORTS,
  SMALL_PHONE_VIEWPORT,
  ...NARROW_VIEWPORTS,
  LANDSCAPE_VIEWPORT,
  ...LAPTOP_WINDOW_VIEWPORTS
]) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('shows the card above the body, clear of the screen and the keys', async ({ page }) => {
      const card = await getBox(await openSharedLink({ page }));
      const body = page.getByRole('region', { name: CALCULATOR_NAME });
      const screen = await getBox(body.locator('.e-screen'));
      const keys = await getBox(body.locator('.e-keys'));

      expect(overlap({ first: card, second: screen }), 'the card over the screen').toBe(false);
      expect(overlap({ first: card, second: keys }), 'the card over the keys').toBe(false);
      expect(card.y + card.height, 'the card above the screen').toBeLessThanOrEqual(screen.y);
      expect(card.x, 'the left of the card').toBeGreaterThanOrEqual(0);
      expect(card.x + card.width, 'the right of the card').toBeLessThanOrEqual(viewport.width);
    });
  });
}
