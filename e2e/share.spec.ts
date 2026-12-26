import { expect, test, type Page } from '@playwright/test';
import {
  BP_COMPACT,
  BP_SHARED_CARD,
  BP_SHORT,
  BP_TALL,
  BP_WIDE,
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  FX_CANVAS_SELECTOR,
  HISTORY_STORAGE_KEY,
  KEY_SELECTOR,
  LANDSCAPE_VIEWPORT,
  LAPTOP_WINDOW_VIEWPORTS,
  LARGE_LANDSCAPE_VIEWPORT,
  NARROW_VIEWPORTS,
  SHARE_CHUNK_PATTERN,
  SHARED_CARD_NAME,
  SHARED_VAT_ADDRESS,
  SMALLEST_LANDSCAPE_VIEWPORT,
  SMALL_LANDSCAPE_VIEWPORT,
  SMALL_PHONE_VIEWPORT,
  SWEEP_WATCH_MS,
  VIEWPORTS,
  WIDE_LANDSCAPE_VIEWPORT
} from './constants';
import { getBox, overlap, waitForStableLayout, watchCanvas } from './utils';

// This spec opens calculations received by link (`SharedCard` guideline, Shared mockup): the card
// above the body or over the top of its screen, the calculation on the screen, ready to go on,
// with the effects of `=`, « Garder dans mon historique », « Fermer », and the toast of a link that
// cannot be read. The share code loads on demand.

/** Text of the calculation of the Share mockup in the card, its thin spaces read as spaces. */
const VAT_CALCULATION_TEXT = '1 250 × 12 % = 150';

/** Text of the expression of the Share mockup on the screen. */
const VAT_EXPRESSION_TEXT = '1 250 × 12 % =';

/** Note of the calculation of the Share mockup. */
const VAT_NOTE = 'TVA facture Dupont';

/** Result of 99 999 999 × 99 999, long enough for the screen to step its size down. */
const LONG_RESULT_TEXT = '9 999 899 900 001';

/** Toast of a link whose calculation cannot be read. */
const INCOMPLETE_LINK_TOAST = 'Ce lien de calcul est incomplet';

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
      if (SHARE_CHUNK_PATTERN.test(new URL(request.url()).pathname)) {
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
      SHARE_CHUNK_PATTERN.test(new URL(request.url()).pathname)
    );

    await page.route(SHARE_CHUNK_PATTERN, route => route.abort());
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

/** A window of the layout tests. */
interface Viewport {
  /** Width in CSS pixels. */
  width: number;
  /** Height in CSS pixels. */
  height: number;
}

/**
 * Distance in pixels allowed between two edges that the layout aligns: the half pixel of a
 * centered box, rounded.
 */
const ALIGNMENT_TOLERANCE = 1;

/** How long a trial click waits for a button of the header to take the press, in milliseconds. */
const TRIAL_CLICK_TIMEOUT_MS = 2000;

/** The computed background of an element without one, such as a tool of the header. */
const TRANSPARENT_BACKGROUND = 'rgba(0, 0, 0, 0)';

/**
 * The windows that the decisions of #447 and #462 name, where the card rises over the header and
 * would run under its buttons: phones in portrait and in landscape, and a tablet lower than its
 * card needs.
 */
const HIDDEN_TOOLS_VIEWPORTS: readonly Viewport[] = [
  SMALL_PHONE_VIEWPORT,
  { width: 640, height: 360 },
  SMALLEST_LANDSCAPE_VIEWPORT,
  LANDSCAPE_VIEWPORT,
  LARGE_LANDSCAPE_VIEWPORT,
  { width: 360, height: 640 },
  { width: 320, height: 568 },
  { width: 768, height: 633 }
];

/** Gives the height of the whole page, which scrolls when it passes the window, in pixels. */
const getPageHeight = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);

/**
 * Tells whether the card sits above the body in a window, where both fit without scrolling: on a
 * phone in portrait at least bp-tall high, and on a tablet or a desktop at least bp-shared-card
 * high. Elsewhere, landscape included, it lies over the top of the screen.
 */
const isCardAbove = ({ width, height }: Viewport) => {
  const isPhone = width <= BP_COMPACT;

  return height >= (isPhone ? BP_TALL : BP_SHARED_CARD);
};

/**
 * Every window of the layout tests, those around the heights from which the card sits above the
 * body, phones over whose header the card rises, the lowest landscape, and low windows on each side
 * of the width from which the page takes two columns (#454).
 */
const CARD_VIEWPORTS: readonly Viewport[] = [
  ...VIEWPORTS,
  { width: 1440, height: 900 },
  { width: 390, height: BP_TALL },
  { width: 390, height: BP_TALL - 1 },
  { width: BP_COMPACT, height: BP_TALL },
  { width: BP_COMPACT + 1, height: BP_TALL },
  { width: 1280, height: BP_SHARED_CARD },
  { width: 1280, height: BP_SHARED_CARD - 1 },
  { width: 1280, height: BP_TALL },
  { width: 768, height: BP_SHARED_CARD },
  { width: 768, height: BP_SHARED_CARD - 1 },
  SMALL_PHONE_VIEWPORT,
  { width: 360, height: 640 },
  { width: 375, height: 553 },
  ...NARROW_VIEWPORTS,
  LANDSCAPE_VIEWPORT,
  LARGE_LANDSCAPE_VIEWPORT,
  WIDE_LANDSCAPE_VIEWPORT,
  SMALL_LANDSCAPE_VIEWPORT,
  SMALLEST_LANDSCAPE_VIEWPORT,
  { width: 320, height: 480 },
  { width: BP_SHORT, height: BP_SHORT },
  { width: BP_SHORT + 1, height: BP_SHORT },
  { width: BP_WIDE, height: 633 },
  { width: BP_WIDE + 1, height: 633 },
  { width: 1280, height: BP_SHORT },
  { width: 1280, height: BP_SHORT + 1 },
  ...LAPTOP_WINDOW_VIEWPORTS
];

// Where the card and the body fit in the window together, the card sits above the body, clear of
// the screen and the keys, and the keys stay whole in the window, the bottom margin of the body and
// the footer scrolling on a tablet or a desktop up to 893px high; on a desktop, the top of the
// history panel stays aligned on the top of the body.
for (const viewport of CARD_VIEWPORTS.filter(isCardAbove)) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('shows the card above the body, its keys whole in the window', async ({ page }) => {
      const cardLocator = await openSharedLink({ page });

      // Measured in the layout that stays, with no tolerance: in a fallback font, before
      // JetBrains Mono loads, the calculation of the card pushes the keys a pixel lower (#245).
      await waitForStableLayout(page);
      const card = await getBox(cardLocator);
      const body = page.getByRole('region', { name: CALCULATOR_NAME });
      const bodyBox = await getBox(body);
      const screen = await getBox(body.locator('.e-screen'));
      const keys = await getBox(body.locator('.e-keys'));

      expect(card.y + card.height, 'the card above the screen').toBeLessThanOrEqual(screen.y);
      expect(overlap({ first: card, second: keys }), 'the card over the keys').toBe(false);
      expect(card.x, 'the left of the card').toBeGreaterThanOrEqual(0);
      expect(card.x + card.width, 'the right of the card').toBeLessThanOrEqual(viewport.width);
      expect(keys.y + keys.height, 'the bottom of the keys').toBeLessThanOrEqual(viewport.height);

      if (viewport.width > BP_WIDE) {
        const panel = await getBox(page.getByRole('complementary'));

        expect(Math.abs(panel.y - bodyBox.y), 'the panel aligned on the body').toBeLessThanOrEqual(
          ALIGNMENT_TOLERANCE
        );
      }
    });
  });
}

// Elsewhere, the card lies over the top of the screen until it closes, and the keys stay whole
// and still: the card covers no key wherever the keys sit beside the screen, as in landscape, or
// the room from the top of the header to the keys holds it. Where it rises over the header, it
// starts at its top. The tools of the header stay above it, pressable, on the background of the
// page, wider than bp-wide and higher than bp-short; elsewhere, they would hide a part of its
// title, and give way (#447).
for (const viewport of CARD_VIEWPORTS.filter(size => !isCardAbove(size))) {
  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('lays the card over the top of the screen, the keys still', async ({ page }) => {
      const keys = page.locator(KEY_SELECTOR);

      await page.goto('/');
      // In the layout that stays: in a fallback font, the body is narrower and its keys elsewhere.
      await waitForStableLayout(page);
      const withoutCard = [await getBox(keys.first()), await getBox(keys.last())];
      const cardLocator = await openSharedLink({ page });

      // Measured once its font has loaded and the card has been placed for its final height.
      await waitForStableLayout(page);
      const card = await getBox(cardLocator);
      const banner = page.getByRole('banner');
      const header = await getBox(banner);
      const body = page.getByRole('region', { name: CALCULATOR_NAME });
      const screen = await getBox(body.locator('.e-screen'));
      const keypad = await getBox(body.locator('.e-keys'));
      const isKeypadBeside = keypad.x >= card.x + card.width;
      const isRoomForCard = isKeypadBeside || card.height <= keypad.y - header.y;
      const isOverHeader = card.y < header.y + header.height;
      const isTitleReached = viewport.width <= BP_WIDE || viewport.height <= BP_SHORT;

      expect([await getBox(keys.first()), await getBox(keys.last())], 'the keys').toEqual(
        withoutCard
      );
      expect(card.x, 'the left of the card').toBeGreaterThanOrEqual(0);
      expect(card.x + card.width, 'the right of the card').toBeLessThanOrEqual(viewport.width);
      expect(overlap({ first: card, second: screen }), 'the card over the screen').toBe(true);

      if (isOverHeader) {
        expect(
          Math.abs(card.y - header.y),
          'the card from the top of the header'
        ).toBeLessThanOrEqual(ALIGNMENT_TOLERANCE);
      }

      const tools = await banner.getByRole('button').all();

      expect(tools.length === 0, 'no tool of the header over the title').toBe(
        isOverHeader && isTitleReached
      );

      for (const tool of tools) {
        const background = await tool.evaluate(
          element => getComputedStyle(element).backgroundColor
        );

        if (isOverHeader) {
          expect(background, 'the background of a tool over the card').not.toBe(
            TRANSPARENT_BACKGROUND
          );
        }

        // A trial click fails when another element, such as the card, would take the press.
        await tool.click({ trial: true, timeout: TRIAL_CLICK_TIMEOUT_MS });
      }

      if (isRoomForCard) {
        expect(overlap({ first: card, second: keypad }), 'the card over the keys').toBe(false);
      } else {
        expect(isOverHeader, 'the card risen over the header').toBe(true);
      }
    });
  });
}

// The card of a calculation with a note is higher than the room down to the keys of these windows,
// or down to the expression in landscape, and rises over the header, whose buttons would hide the
// end of its title: they give way until it closes (#447, #462).
for (const viewport of HIDDEN_TOOLS_VIEWPORTS) {
  test.describe(`at ${viewport.width} × ${viewport.height}, the card over the header`, () => {
    test.use({ viewport });

    test('hides the buttons of the header until the card closes, the keys still (#447)', async ({
      page
    }) => {
      const banner = page.getByRole('banner');
      const buttons = banner.getByRole('button');
      const keys = page.locator('.e-keys');

      await page.goto('/');
      await waitForStableLayout(page);
      const buttonCount = await buttons.count();
      const withoutCard = { keys: await getBox(keys), pageHeight: await getPageHeight(page) };

      expect(buttonCount, 'the buttons of the header without the card').toBeGreaterThan(0);

      const card = await openSharedLink({ page });
      await waitForStableLayout(page);

      expect(
        Math.abs((await getBox(card)).y - (await getBox(banner)).y),
        'the card from the top of the header'
      ).toBeLessThanOrEqual(ALIGNMENT_TOLERANCE);
      await expect(buttons).toHaveCount(0);
      expect({ keys: await getBox(keys), pageHeight: await getPageHeight(page) }).toEqual(
        withoutCard
      );

      await page.keyboard.press('Tab');
      await expect(card.getByRole('button', { name: 'Garder dans mon historique' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(card.getByRole('button', { name: 'Fermer' })).toBeFocused();
      await page.keyboard.press('Enter');

      await expect(card).toBeHidden();
      await expect(buttons).toHaveCount(buttonCount);
      expect(await getBox(keys), 'the keys once the card closes').toEqual(withoutCard.keys);
    });
  });
}

/** Gives the boxes of the expression and of the result on the screen of the calculator. */
const getCalculationBoxes = async (page: Page) => {
  const body = page.getByRole('region', { name: CALCULATOR_NAME });

  return {
    expression: await getBox(body.locator('.e-screen__expr')),
    result: await getBox(body.locator('.e-screen__result-line'))
  };
};

// In landscape on a phone narrower than 932px, the link to the author takes a second line of the
// footer, and the screen gives it 44px (#416): the card no longer fits between the header and the
// expression, and starts at the top of the header rather than covering the calculation (#462).
for (const viewport of [LANDSCAPE_VIEWPORT, LARGE_LANDSCAPE_VIEWPORT]) {
  test.describe(`in landscape at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('leaves the expression and the result of the screen clear (#462)', async ({ page }) => {
      const cardLocator = await openSharedLink({ page });

      await waitForStableLayout(page);
      const card = await getBox(cardLocator);
      const { expression, result } = await getCalculationBoxes(page);

      expect(expression.height, 'the height of the expression').toBeGreaterThan(0);
      expect(card.y + card.height, 'the bottom of the card').toBeLessThanOrEqual(expression.y);
      expect(overlap({ first: card, second: result }), 'the card over the result').toBe(false);
    });
  });
}

// The place of the card is settled when it shows: the expression, which the card leaves clear, moves
// as the result of a calculation typed under it steps its size down, and the card does not (#462).
for (const viewport of [LANDSCAPE_VIEWPORT, WIDE_LANDSCAPE_VIEWPORT]) {
  test.describe(`typing in landscape at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test('keeps the card still while a calculation is typed under it (#462)', async ({ page }) => {
      const card = await openSharedLink({ page });

      await waitForStableLayout(page);
      const before = { card: await getBox(card), ...(await getCalculationBoxes(page)) };

      await page.keyboard.press('Escape');
      await waitForStableLayout(page);
      expect(await getBox(card), 'the card over an empty expression').toEqual(before.card);

      await page.keyboard.type('99999999*99999=');
      await expect(
        page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
      ).toHaveText(LONG_RESULT_TEXT);
      await waitForStableLayout(page);
      const { expression } = await getCalculationBoxes(page);

      expect(expression.y, 'the expression, lower over a smaller result').toBeGreaterThan(
        before.expression.y
      );
      expect(await getBox(card), 'the card after =').toEqual(before.card);
    });
  });
}

// In landscape on a wide phone, whose footer holds on one line, the card covers only the empty top
// of the screen, which shows its calculation at its bottom: the card looks as above the body.
test.describe(`in landscape at ${WIDE_LANDSCAPE_VIEWPORT.width} × ${WIDE_LANDSCAPE_VIEWPORT.height}`, () => {
  test.use({ viewport: WIDE_LANDSCAPE_VIEWPORT });

  test('shows the card between the header and the calculation of the screen', async ({ page }) => {
    const card = await getBox(await openSharedLink({ page }));
    const header = await getBox(page.getByRole('banner'));
    const { expression, result } = await getCalculationBoxes(page);

    expect(card.y, 'the card under the header').toBeGreaterThanOrEqual(header.y + header.height);
    expect(overlap({ first: card, second: expression }), 'the card over the expression').toBe(
      false
    );
    expect(overlap({ first: card, second: result }), 'the card over the result').toBe(false);
  });
});

// Opening a shared calculation plays the effects of `=`, the amber wave from `=` and the line
// cleared under the screen, which draws on the canvas of the bursts; nothing when the system asks
// for less motion.
test.describe('opening a link, with the effects on', () => {
  test.use({ viewport: VIEWPORTS[0], reducedMotion: 'no-preference' });

  test('plays the effects of = on opening a shared calculation', async ({ page }) => {
    await openSharedLink({ page });
    await page.locator(FX_CANVAS_SELECTOR).waitFor({ state: 'attached' });

    const effects = await watchCanvas({
      page,
      selector: FX_CANVAS_SELECTOR,
      durationMs: SWEEP_WATCH_MS
    });

    expect(effects.anywhere, 'the line cleared and its particles').toBeGreaterThan(0);
  });

  test('plays nothing on opening the calculator without a link', async ({ page }) => {
    await page.goto('/');
    await page.locator(FX_CANVAS_SELECTOR).waitFor({ state: 'attached' });

    const effects = await watchCanvas({
      page,
      selector: FX_CANVAS_SELECTOR,
      durationMs: SWEEP_WATCH_MS
    });

    expect(effects.anywhere, 'the canvas of the bursts').toBe(0);
  });
});

test.describe('opening a link, when the system asks for less motion', () => {
  test.use({ viewport: VIEWPORTS[0], reducedMotion: 'reduce' });

  test('plays no effect on opening a shared calculation', async ({ page }) => {
    await openSharedLink({ page });
    await page.locator(FX_CANVAS_SELECTOR).waitFor({ state: 'attached' });

    const effects = await watchCanvas({
      page,
      selector: FX_CANVAS_SELECTOR,
      durationMs: SWEEP_WATCH_MS
    });

    expect(effects.anywhere, 'the canvas of the bursts').toBe(0);
  });
});
