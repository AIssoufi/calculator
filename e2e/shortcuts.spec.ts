import { expect, test, type Page } from '@playwright/test';

import {
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  HIT_MIN,
  KEY_SELECTOR,
  LANDSCAPE_VIEWPORT,
  NARROW_VIEWPORTS,
  VIEWPORTS
} from './constants';
import { getBox, overlap } from './utils';

/** Name of the button laid over the result (journal J124 of `ECARTS.md`). */
const COPY_RESULT_NAME = 'Copier le résultat';

/** 1 250,75 × 2, typed on the keyboard. */
const TYPED_KEYS = '1250.75*2=';

/** The result of {@link TYPED_KEYS}, as the screen writes it, with the narrow space of Q27. */
const SHOWN_RESULT = '2 501,5';

/** The result of {@link TYPED_KEYS}, as the clipboard gets it, the way a spreadsheet reads it (Q45). */
const COPIED_RESULT = '2501,5';

/** What the clipboard holds before a press that must copy nothing. */
const EARLIER_CLIPBOARD = 'texte copié avant';

/** Toast of a copy. */
const COPIED_TOAST = 'Copié';

/** The copy shortcut of the platform: ⌘C on a Mac, where the tests may run, and Ctrl C elsewhere. */
const COPY_CHORD = 'ControlOrMeta+c';

/** A phone, where the history opens in a sheet. */
const PHONE_VIEWPORT = VIEWPORTS[0];

// Opens the app and waits until React has rendered the screen, right after which the keys attach
// their keydown listeners in an effect: a key typed before them would be lost (see #36). Returns
// the body of the calculator, its result and the button that copies it.
const openCalculator = async (page: Page) => {
  await page.goto('/');

  const body = page.getByRole('region', { name: CALCULATOR_NAME });
  const result = body.getByRole('status');

  await expect(result).toBeVisible();

  return { body, result, copy: body.getByRole('button', { name: COPY_RESULT_NAME }) };
};

/** Reads the text of the clipboard, which the context must be allowed to read. */
const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

/** Writes a text to the clipboard, which the context must be allowed to write. */
const writeClipboard = (page: Page, text: string) =>
  page.evaluate(value => navigator.clipboard.writeText(value), text);

test.describe('copies the result', () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('with a click on it, says so, and leaves Enter to = (J124)', async ({ page }) => {
    const { result, copy } = await openCalculator(page);

    await page.keyboard.type(TYPED_KEYS);
    await expect(result).toHaveText(SHOWN_RESULT);
    await copy.click();

    await expect(page.getByText(COPIED_TOAST)).toBeVisible();
    expect(await readClipboard(page)).toBe(COPIED_RESULT);
    await expect(copy).not.toBeFocused();

    await page.keyboard.type('+1');
    await page.keyboard.press('Enter');

    await expect(result).toHaveText('2 502,5');
  });

  test('with Enter on the focused button', async ({ page }) => {
    const { copy } = await openCalculator(page);

    await page.keyboard.type(TYPED_KEYS);
    await copy.focus();
    await page.keyboard.press('Enter');

    await expect(page.getByText(COPIED_TOAST)).toBeVisible();
    expect(await readClipboard(page)).toBe(COPIED_RESULT);
  });

  test('with Ctrl C, or ⌘C on a Mac, the screen unchanged', async ({ page }) => {
    const { result } = await openCalculator(page);

    await page.keyboard.type(TYPED_KEYS);
    await page.keyboard.press(COPY_CHORD);

    await expect(page.getByText(COPIED_TOAST)).toBeVisible();
    expect(await readClipboard(page)).toBe(COPIED_RESULT);
    await expect(result).toHaveText(SHOWN_RESULT);
  });

  test('leaves Ctrl C to the browser while text is selected', async ({ page }) => {
    await openCalculator(page);

    await page.keyboard.type(TYPED_KEYS);
    await writeClipboard(page, EARLIER_CLIPBOARD);
    await page.getByRole('link', { name: /Code source sur GitHub/ }).selectText();
    await page.keyboard.press(COPY_CHORD);

    expect(await readClipboard(page)).not.toBe(COPIED_RESULT);
    await expect(page.getByText(COPIED_TOAST)).toHaveCount(0);
  });

  test('copies nothing while the screen shows an error, and offers no button', async ({ page }) => {
    const { result, copy } = await openCalculator(page);

    await page.keyboard.type('6/0=');
    await expect(result).toHaveText('Erreur');
    await writeClipboard(page, EARLIER_CLIPBOARD);
    await page.keyboard.press(COPY_CHORD);

    await expect(copy).toHaveCount(0);
    expect(await readClipboard(page)).toBe(EARLIER_CLIPBOARD);
    await expect(page.getByText(COPIED_TOAST)).toHaveCount(0);
  });
});

test.describe('H', () => {
  test('closes and opens the history panel at 1520 × 972', async ({ page }) => {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await openCalculator(page);
    const button = page.getByRole('button', { name: 'Historique' });
    const panel = page.getByRole('complementary', { name: 'Historique' });

    await expect(button).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('h');

    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(panel).toBeHidden();

    await page.keyboard.press('h');

    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(panel).toBeVisible();
  });

  // The sheet gives the focus back to where it was when H opened it, the page: the typing goes on.
  test('opens the sheet of the history on a phone, closes it, and the typing goes on', async ({
    page
  }) => {
    await page.setViewportSize(PHONE_VIEWPORT);
    const { result } = await openCalculator(page);
    const sheet = page.getByRole('dialog', { name: 'Historique' });

    await page.keyboard.type('7');
    await page.keyboard.press('h');

    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Fermer' })).toBeFocused();

    await page.keyboard.press('h');

    await expect(sheet).toBeHidden();
    await expect(result).toHaveText('7');

    await page.keyboard.type('8');

    await expect(result).toHaveText('78');
  });

  test('types h in the search of the sheet rather than closing it (R9)', async ({ page }) => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await openCalculator(page);
    const sheet = page.getByRole('dialog', { name: 'Historique' });

    await page.keyboard.press('h');
    await sheet.getByRole('searchbox').click();
    await page.keyboard.type('h');

    await expect(sheet.getByRole('searchbox')).toHaveValue('h');
    await expect(sheet).toBeVisible();
  });
});

// The button lies over the line of the result, so that a click on the number copies it, at least
// hit-min wide and high, and never over a key.
for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT, ...NARROW_VIEWPORTS]) {
  test(`lays the copy button over the result, clear of the keys, at ${viewport.width} × ${viewport.height}`, async ({
    page
  }) => {
    await page.setViewportSize(viewport);
    const { body, result, copy } = await openCalculator(page);

    await page.keyboard.type(TYPED_KEYS);
    const copyBox = await getBox(copy);
    const resultBox = await getBox(result);

    expect(copyBox.width).toBeGreaterThanOrEqual(HIT_MIN);
    expect(copyBox.height).toBeGreaterThanOrEqual(HIT_MIN);
    expect(copyBox.x).toBeLessThanOrEqual(resultBox.x + 1);
    expect(copyBox.x + copyBox.width).toBeGreaterThanOrEqual(resultBox.x + resultBox.width - 1);

    for (const key of await body.locator(KEY_SELECTOR).all()) {
      expect(overlap({ first: copyBox, second: await getBox(key) })).toBe(false);
    }
  });
}
