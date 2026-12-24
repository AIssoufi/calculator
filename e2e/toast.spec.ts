import { expect, test, type Page } from '@playwright/test';
import {
  BP_COMPACT,
  BP_SHORT,
  BP_TALL,
  BP_WIDE,
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  HISTORY_CHUNK_PATTERN,
  LANDSCAPE_VIEWPORT,
  LAPTOP_WINDOW_VIEWPORTS,
  NARROW_VIEWPORTS,
  SMALL_LANDSCAPE_VIEWPORT,
  SMALL_PHONE_VIEWPORT,
  UNAVAILABLE_TOAST_TEXT,
  VIEWPORTS
} from './constants';
import { getBox, overlap } from './utils';

// This spec checks where the toast of the page shows, for each window of the table of the Toast
// guideline: never over a key, never past the window. The toast « Historique indisponible ·
// Recharger », the widest the page shows, comes when the chunk of the history fails to load.

/** `space-4` of the tokens: the least room the toast leaves on each side of the window. */
const SPACE_4 = 16;

/** `space-8` of the tokens: the room under the toast at the bottom of the window. */
const SPACE_8 = 32;

/**
 * Distance in pixels allowed between a measured place and the expected one: the half pixel of a
 * centered box, rounded.
 */
const POSITION_TOLERANCE = 1;

/** Where the toast of the page shows in a window (`Toast` guideline). */
type ToastPlace = 'header' | 'header of the screen column' | 'bottom';

/** A window of the test. */
interface Viewport {
  /** Width in CSS pixels. */
  width: number;
  /** Height in CSS pixels. */
  height: number;
}

/** Parameters of {@link showUnavailableToast}. */
interface ShowUnavailableToastParams {
  /** Page of the test. */
  page: Page;
  /** Window of the page, which tells whether the history is a panel or a sheet. */
  viewport: Viewport;
}

/** Gives the place of the toast in a window, as the table of the Toast guideline does. */
const getToastPlace = ({ width, height }: Viewport): ToastPlace => {
  const hasTwoColumns = width > BP_SHORT && height <= BP_SHORT;
  if (hasTwoColumns) {
    return 'header of the screen column';
  }

  const isPhoneInPortrait = width <= BP_COMPACT;
  const isTightenedWindow = height < BP_TALL;

  return isPhoneInPortrait || isTightenedWindow ? 'header' : 'bottom';
};

/** Tells whether a window shows the history in a panel, which loads its content with the page. */
const showsPanel = ({ width, height }: Viewport) => width > BP_WIDE && height > BP_SHORT;

/** Opens the app with the history unavailable, and shows its toast. */
const showUnavailableToast = async ({ page, viewport }: ShowUnavailableToastParams) => {
  await page.route(HISTORY_CHUNK_PATTERN, route => route.abort());
  await page.goto('/');
  await expect(
    page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status')
  ).toBeVisible();

  if (!showsPanel(viewport)) {
    await page.getByRole('button', { name: 'Historique' }).click();
  }

  const toast = page.locator('.e-toast');

  await expect(toast).toHaveText(UNAVAILABLE_TOAST_TEXT);

  return toast;
};

/**
 * Every window of the layout tests, those around the breakpoints of the table, and low windows on
 * each side of the width from which the page takes two columns (#454).
 */
const TOAST_VIEWPORTS: readonly Viewport[] = [
  ...VIEWPORTS,
  { width: 1440, height: 900 },
  SMALL_PHONE_VIEWPORT,
  ...NARROW_VIEWPORTS,
  LANDSCAPE_VIEWPORT,
  SMALL_LANDSCAPE_VIEWPORT,
  { width: 320, height: 480 },
  { width: BP_SHORT, height: BP_SHORT },
  { width: BP_SHORT + 1, height: BP_SHORT },
  ...LAPTOP_WINDOW_VIEWPORTS
];

for (const viewport of TOAST_VIEWPORTS) {
  const place = getToastPlace(viewport);

  test.describe(`at ${viewport.width} × ${viewport.height}`, () => {
    test.use({ viewport });

    test(`shows the toast of the page at the ${place}, clear of the keys`, async ({ page }) => {
      const toast = await getBox(await showUnavailableToast({ page, viewport }));
      const keys = await page
        .getByRole('region', { name: CALCULATOR_NAME })
        .locator('.e-keys')
        .getByRole('button')
        .all();

      for (const key of keys) {
        expect(overlap({ first: toast, second: await getBox(key) }), 'a key under the toast').toBe(
          false
        );
      }

      expect(toast.x, 'the room left of the toast').toBeGreaterThanOrEqual(0);
      expect(toast.y, 'the room above the toast').toBeGreaterThanOrEqual(0);
      expect(toast.x + toast.width, 'the right of the toast').toBeLessThanOrEqual(viewport.width);
      expect(toast.y + toast.height, 'the bottom of the toast').toBeLessThanOrEqual(
        viewport.height
      );

      if (place === 'header of the screen column') {
        const header = await getBox(page.getByRole('banner'));
        const column = await getBox(
          page.getByRole('region', { name: CALCULATOR_NAME }).locator('.e-screen')
        );
        const firstKey = await getBox(keys[0]);

        expect(overlap({ first: toast, second: header }), 'the toast over the header').toBe(true);
        expect(toast.y, 'the toast from the top of the header').toBeLessThanOrEqual(
          header.y + header.height / 2
        );
        expect(
          Math.abs(toast.x + toast.width / 2 - (column.x + column.width / 2)),
          'the toast centered in the column'
        ).toBeLessThanOrEqual(POSITION_TOLERANCE);
        expect(toast.x, 'the toast inside the column').toBeGreaterThanOrEqual(
          column.x - POSITION_TOLERANCE
        );
        expect(toast.x + toast.width, 'the toast left of the keys').toBeLessThan(firstKey.x);

        return;
      }

      const toastCenterX = toast.x + toast.width / 2;

      expect(Math.abs(toastCenterX - viewport.width / 2), 'the toast centered').toBeLessThanOrEqual(
        POSITION_TOLERANCE
      );
      expect(toast.x, 'the room left of the toast').toBeGreaterThanOrEqual(SPACE_4);

      if (place === 'header') {
        const header = await getBox(page.getByRole('banner'));

        expect(overlap({ first: toast, second: header }), 'the toast over the header').toBe(true);
        expect(toast.y, 'the toast from the top of the header').toBeLessThanOrEqual(
          header.y + header.height / 2
        );

        return;
      }

      expect(
        Math.abs(viewport.height - (toast.y + toast.height) - SPACE_8),
        'the room under the toast'
      ).toBeLessThanOrEqual(POSITION_TOLERANCE);
    });
  });
}

test.describe('on the narrowest phone', () => {
  test.use({ viewport: NARROW_VIEWPORTS[0] });

  test('takes the action of the toast under its text rather than past the window', async ({
    page
  }) => {
    const toast = await showUnavailableToast({ page, viewport: NARROW_VIEWPORTS[0] });
    const icon = await getBox(toast.locator('svg'));
    const action = await getBox(toast.getByRole('button', { name: 'Recharger' }));

    expect(action.y, 'the action under the text').toBeGreaterThanOrEqual(icon.y + icon.height);
  });

  test('lets the buttons of the header take a press while no toast shows', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Historique' }).click();

    await expect(page.getByRole('dialog', { name: 'Historique' })).toBeVisible();
  });
});

test.describe('on the desktop of the captures', () => {
  test.use({ viewport: DESKTOP_VIEWPORT });

  test('keeps the toast on one line where it has the room', async ({ page }) => {
    const toast = await showUnavailableToast({ page, viewport: DESKTOP_VIEWPORT });
    const icon = await getBox(toast.locator('svg'));
    const action = await getBox(toast.getByRole('button', { name: 'Recharger' }));

    expect(action.y, 'the action beside the text').toBeLessThan(icon.y + icon.height);
  });
});
