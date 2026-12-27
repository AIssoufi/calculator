import { expect, test, type Page } from '@playwright/test';

import {
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  ENGLISH_CALCULATOR_NAME,
  ENGLISH_CHUNK_PATTERN,
  ENGLISH_LOCALE,
  FRENCH_LOCALE,
  HIT_MIN,
  LANDSCAPE_VIEWPORT,
  LANGUAGE_STORAGE_KEY,
  NARROW_VIEWPORTS,
  RESULT_SELECTOR,
  SETTINGS_NAME,
  VIEWPORTS
} from './constants';
import { getBox, openSettingsPanel, readWords } from './utils';

// This spec chooses the language of the page by hand, in the Settings panel (#492): the page turns
// to it at once, without losing the calculation, and opens in it at the next visit, whatever the
// language of the browser. Every test asks for the language of its browser.

/** What the page shows in a language, and what the panel names in it. */
interface PageLanguage {
  /** Code of the language, which the page declares. */
  code: string;
  /** Name of the language, the same on both pages. */
  name: string;
  /** Title of the tab, and name of the region of the calculator. */
  title: string;
  /** Name of the Settings panel, and of the button that opens it. */
  settings: string;
  /** Name of the group of the languages. */
  group: string;
  /** Name of the button that closes the panel. */
  close: string;
}

const FRENCH: PageLanguage = {
  code: 'fr',
  name: 'Français',
  title: CALCULATOR_NAME,
  settings: SETTINGS_NAME,
  group: 'Langue',
  close: 'Fermer'
};

const ENGLISH: PageLanguage = {
  code: 'en',
  name: 'English',
  title: ENGLISH_CALCULATOR_NAME,
  settings: 'Settings',
  group: 'Language',
  close: 'Close'
};

/** Each language of a browser: the language that the page opens in, and the other one. */
const BROWSERS = [
  { locale: FRENCH_LOCALE, own: FRENCH, other: ENGLISH },
  { locale: ENGLISH_LOCALE, own: ENGLISH, other: FRENCH }
];

/** Presses of Tab from « Fermer » to English: the three segments of the effects, then Français. */
const TABS_TO_ENGLISH = 5;

/**
 * Share of a row that must be in sight once the panel has scrolled to its end: the scroll stops on
 * a whole pixel, and the row, whose top does not, may lose a fraction of one.
 */
const WHOLE_ROW_RATIO = 0.95;

/**
 * The words that the page and its panel share in both languages: the keys that clear, the operator
 * +, the shortcut of the history, Ctrl, the names of the languages, the name of the author, « Source
 * code » and « Add a note ».
 */
const COMMON_WORDS = [
  'ac',
  'adam',
  'c',
  'code',
  'ctrl',
  'english',
  'français',
  'h',
  'issoufi',
  'note',
  'plus',
  'source'
];

/** Opens the calculator, waits until it shows in a language and returns its result. */
const openCalculator = async ({ page, language }: { page: Page; language: PageLanguage }) => {
  await page.goto('/');
  await expectLanguage({ page, language });

  return page.locator(RESULT_SELECTOR);
};

/** Checks that the page shows in a language, and declares it. */
const expectLanguage = async ({ page, language }: { page: Page; language: PageLanguage }) => {
  await expect(page.locator('html')).toHaveAttribute('lang', language.code);
  await expect(page).toHaveTitle(language.title);
  await expect(page.locator(RESULT_SELECTOR)).toBeVisible();
};

/** Gives the segment of a language in the panel, on a page in any language. */
const getSegment = ({ page, language }: { page: Page; language: PageLanguage }) =>
  page.getByRole('dialog').getByRole('button', { name: language.name, exact: true });

/** Opens the panel of a page in a language, and chooses another language there. */
const choose = async ({ page, from, to }: { page: Page; from: PageLanguage; to: PageLanguage }) => {
  await openSettingsPanel(page, from.settings);
  await getSegment({ page, language: to }).click();
  await expect(page.getByRole('dialog', { name: to.settings })).toBeVisible();
  await expect(getSegment({ page, language: to })).toHaveAttribute('aria-pressed', 'true');
  await expect(getSegment({ page, language: from })).toHaveAttribute('aria-pressed', 'false');
};

test.describe('in the middle of a calculation', () => {
  test.use({ locale: FRENCH_LOCALE, viewport: DESKTOP_VIEWPORT });

  test('turns to English and back, the calculation and the history still there', async ({
    page
  }) => {
    const result = await openCalculator({ page, language: FRENCH });
    const rows = page.locator('.history-row__summary');

    await page.keyboard.type('1000.5*2=');
    await expect(rows).toHaveCount(1);
    await page.keyboard.type('1250.5');
    await expect(result).toHaveText('1 250,5');

    await choose({ page, from: FRENCH, to: ENGLISH });
    await page.keyboard.press('Escape');

    await expectLanguage({ page, language: ENGLISH });
    await expect(result).toHaveText('1,250.5');
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText('2,001');

    await page.keyboard.type('+');
    await choose({ page, from: ENGLISH, to: FRENCH });
    await page.keyboard.press('Escape');

    await expectLanguage({ page, language: FRENCH });
    await expect(rows).toHaveCount(1);

    await page.keyboard.type('2=');

    await expect(result).toHaveText('1 252,5');
    await expect(rows).toHaveCount(2);
  });
});

for (const { locale, own, other } of BROWSERS) {
  test.describe(`a browser in ${locale}`, () => {
    test.use({ locale, viewport: DESKTOP_VIEWPORT });

    test(`opens in ${other.name} once it is chosen, and sets no cookie`, async ({
      page,
      context
    }) => {
      await openCalculator({ page, language: own });
      await choose({ page, from: own, to: other });
      await page.close();

      const nextVisit = await context.newPage();

      await openCalculator({ page: nextVisit, language: other });
      await openSettingsPanel(nextVisit, other.settings);

      await expect(getSegment({ page: nextVisit, language: other })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      expect(await context.cookies(), 'the cookies of the site').toEqual([]);
    });

    test('opens in its own language when the kept one is unreadable', async ({ page }) => {
      await page.addInitScript(key => {
        window.localStorage.setItem(key, '{"language":');
      }, LANGUAGE_STORAGE_KEY);
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));

      const result = await openCalculator({ page, language: own });
      await page.keyboard.type('7*6=');

      await expect(result).toHaveText('42');
      expect(errors).toEqual([]);
    });

    test('opens in its own language when it refuses to keep data, and still changes', async ({
      page
    }) => {
      await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {
          get: () => {
            throw new DOMException('The operation is insecure.', 'SecurityError');
          }
        });
      });
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));

      const result = await openCalculator({ page, language: own });
      await page.keyboard.type('7*6=');
      await expect(result).toHaveText('42');
      await choose({ page, from: own, to: other });

      await expectLanguage({ page, language: other });
      await expect(result).toHaveText('42');
      expect(errors).toEqual([]);
    });
  });
}

test.describe('with the keyboard alone', () => {
  test.use({ locale: FRENCH_LOCALE, viewport: DESKTOP_VIEWPORT });

  test('reaches the choice, changes it and keeps the focus on it', async ({ page }) => {
    await openCalculator({ page, language: FRENCH });
    await page.keyboard.press('?');
    await expect(page.getByRole('button', { name: FRENCH.close })).toBeFocused();

    for (let press = 0; press < TABS_TO_ENGLISH; press += 1) {
      await page.keyboard.press('Tab');
    }

    const english = getSegment({ page, language: ENGLISH });

    await expect(english).toBeFocused();
    await expect(english).toBeInViewport();
    await expect(page.getByRole('group', { name: FRENCH.group })).toMatchAriaSnapshot(`
      - group "Langue":
        - button "Français" [pressed]
        - button "English"
    `);

    await page.keyboard.press('Enter');

    await expect(page.getByRole('group', { name: ENGLISH.group })).toMatchAriaSnapshot(`
      - group "Language":
        - button "Français"
        - button "English" [pressed]
    `);
    await expect(english).toBeFocused();
    await expect(english).toHaveAttribute('lang', ENGLISH.code);
    await expect(getSegment({ page, language: FRENCH })).toHaveAttribute('lang', FRENCH.code);
  });
});

test.describe('when the English texts do not load', () => {
  test.use({ locale: FRENCH_LOCALE, viewport: DESKTOP_VIEWPORT });

  test('stays in French, says so in English, and opens in English after "Reload"', async ({
    page
  }) => {
    await page.route(ENGLISH_CHUNK_PATTERN, route => route.abort());
    const result = await openCalculator({ page, language: FRENCH });

    await openSettingsPanel(page);
    await getSegment({ page, language: ENGLISH }).click();

    const toast = page.locator('.e-toast');
    const reload = toast.getByRole('button', { name: 'Reload' });

    // The page stays in French, so the toast declares its own language to screen readers (#522).
    await expect(toast).toHaveText('English unavailableReload');
    await expect(toast.getByText('English unavailable')).toHaveAttribute('lang', ENGLISH.code);
    await expect(reload).toHaveAttribute('lang', ENGLISH.code);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expectLanguage({ page, language: FRENCH });
    await page.keyboard.type('7*6=');
    await expect(result).toHaveText('42');

    await page.unroute(ENGLISH_CHUNK_PATTERN);
    await reload.click();

    await expectLanguage({ page, language: ENGLISH });
  });
});

test('the panel in English shares no word with the panel in French', async ({ browser }) => {
  const readPanelWords = async ({ locale, own }: { locale: string; own: PageLanguage }) => {
    const context = await browser.newContext({ locale, viewport: DESKTOP_VIEWPORT });

    try {
      const page = await context.newPage();

      await openCalculator({ page, language: own });
      await openSettingsPanel(page, own.settings);

      return await readWords(page);
    } finally {
      await context.close();
    }
  };
  const [frenchWords, englishWords] = [
    await readPanelWords(BROWSERS[0]),
    await readPanelWords(BROWSERS[1])
  ];

  expect(frenchWords).toEqual(expect.arrayContaining(['désactivés', 'fermer', 'pourcentage']));
  expect(englishWords).toEqual(expect.arrayContaining(['off', 'close', 'percent']));
  expect(englishWords.filter(word => frenchWords.includes(word)).sort()).toEqual(COMMON_WORDS);
});

for (const viewport of [VIEWPORTS[0], LANDSCAPE_VIEWPORT, ...NARROW_VIEWPORTS]) {
  for (const { locale, own } of BROWSERS) {
    test.describe(`at ${viewport.width} × ${viewport.height}, in ${locale}`, () => {
      test.use({ locale, viewport });

      test('leaves the effects in sight and the shortcuts within reach', async ({ page }) => {
        await openCalculator({ page, language: own });
        const { dialog } = await openSettingsPanel(page, own.settings);
        const panelBox = await getBox(dialog);
        const segments = await dialog.locator('.e-seg button').all();

        await expect(dialog.getByRole('group').first()).toBeInViewport({ ratio: 1 });
        expect(segments).toHaveLength(5);

        for (const segment of segments) {
          await segment.scrollIntoViewIfNeeded();
          const box = await getBox(segment);
          const cutWidth = await segment.evaluate(
            element => element.scrollWidth - element.clientWidth
          );

          expect(box.height).toBeGreaterThanOrEqual(HIT_MIN);
          expect(box.x).toBeGreaterThanOrEqual(panelBox.x);
          expect(box.x + box.width).toBeLessThanOrEqual(panelBox.x + panelBox.width);
          expect(cutWidth, 'the width of the label out of its segment').toBeLessThanOrEqual(0);
        }

        const lastShortcut = dialog.locator('.shortcut-list__row').last();

        await lastShortcut.scrollIntoViewIfNeeded();
        await expect(lastShortcut).toBeInViewport({ ratio: WHOLE_ROW_RATIO });
        await expect(dialog.getByRole('button', { name: own.close })).toBeInViewport({ ratio: 1 });
      });
    });
  }
}
