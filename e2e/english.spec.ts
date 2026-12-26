import { expect, test, type Page } from '@playwright/test';

import {
  CALCULATOR_NAME,
  ENGLISH_CALCULATOR_NAME,
  ENGLISH_LOCALE,
  RESULT_SELECTOR,
  VIEWPORTS
} from './constants';

// This spec opens the page with a browser that is not in French: its first visit shows the page,
// its messages and its numbers in English (decision 0031). The other specs read the page in French.

/** A phone, where the history, whose texts are still in French, stays behind its button. */
const PHONE_VIEWPORT = VIEWPORTS[0];

/** A browser in French, and browsers in other languages, which all open the page in English. */
const FRENCH_LOCALES = ['fr-FR', 'fr-CA'];
const OTHER_LOCALES = [ENGLISH_LOCALE, 'en-GB', 'de-DE', 'ja-JP'];

/** Name of the button laid over the result, in each language. */
const COPY_RESULT_NAME = 'Copy the result';
const FRENCH_COPY_RESULT_NAME = 'Copier le résultat';

/**
 * The words that are the same in both languages: the keys that clear, the operator +, the shortcut
 * of the history, the name of the author, « Source code » and « Add a note ».
 */
const COMMON_WORDS = ['ac', 'adam', 'c', 'code', 'h', 'issoufi', 'note', 'plus', 'source'];

/** Attributes whose text a user reads or hears. */
const READ_ATTRIBUTES = ['aria-label', 'aria-description', 'title', 'alt', 'placeholder'];

/** Opens the calculator, waits until it shows and returns its result. */
const openCalculator = async (page: Page) => {
  await page.goto('/');

  const result = page.locator(RESULT_SELECTOR);

  await expect(result).toHaveText('0');

  return result;
};

/** Lists the words of the page that a user reads or hears, in lower case, its title included. */
const readWords = async (page: Page): Promise<string[]> => {
  const texts = await page.evaluate(attributes => {
    const elements = [...document.body.querySelectorAll('*:not(noscript, script, style)')];

    return [
      document.title,
      ...elements.flatMap(element => [
        ...[...element.childNodes]
          .filter(node => node.nodeType === Node.TEXT_NODE)
          .map(node => node.textContent ?? ''),
        ...attributes.map(name => element.getAttribute(name) ?? '')
      ])
    ];
  }, READ_ATTRIBUTES);
  const words = texts.flatMap(text => text.toLowerCase().match(/\p{L}+/gu) ?? []);

  return [...new Set(words)].sort();
};

test.use({ viewport: PHONE_VIEWPORT, permissions: ['clipboard-read', 'clipboard-write'] });

test('shows none of the words of the page in French', async ({ browser }) => {
  const readPageWords = async (locale: string) => {
    const context = await browser.newContext({ locale, viewport: PHONE_VIEWPORT });

    try {
      const page = await context.newPage();

      await openCalculator(page);
      // An error, and a digit after it, show the texts that the page at rest leaves out.
      const restingWords = await readWords(page);

      await page.keyboard.type('6/0=');
      const errorWords = await readWords(page);

      await page.keyboard.press('Escape');
      await page.keyboard.type('2+3*4=');
      await expect(page.locator(RESULT_SELECTOR)).toHaveText('20');

      return [...new Set([...restingWords, ...errorWords, ...(await readWords(page))])];
    } finally {
      await context.close();
    }
  };
  const [frenchWords, englishWords] = [
    await readPageWords(FRENCH_LOCALES[0]),
    await readPageWords(ENGLISH_LOCALE)
  ];

  expect(frenchWords).toEqual(expect.arrayContaining(['calculatrice', 'erreur', 'historique']));
  expect(englishWords).toEqual(expect.arrayContaining(['calculator', 'error', 'history']));
  expect(englishWords.filter(word => frenchWords.includes(word)).sort()).toEqual(COMMON_WORDS);
});

for (const locale of OTHER_LOCALES) {
  test.describe(`a browser in ${locale}`, () => {
    test.use({ locale });

    test('opens the page in English, and writes the numbers in English', async ({ page }) => {
      const result = await openCalculator(page);

      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page).toHaveTitle(ENGLISH_CALCULATOR_NAME);
      await expect(page.getByRole('region', { name: ENGLISH_CALCULATOR_NAME })).toBeVisible();

      await page.keyboard.type('1250.5');

      await expect(result).toHaveText('1,250.5');
    });
  });
}

for (const locale of FRENCH_LOCALES) {
  test.describe(`a browser in ${locale}`, () => {
    test.use({ locale });

    test('keeps the page, its numbers and its copy in French', async ({ page }) => {
      const result = await openCalculator(page);

      await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
      await expect(page).toHaveTitle(CALCULATOR_NAME);

      await page.keyboard.type('1250.5');
      // The narrow no-break space (U+202F) separates the thousands.
      await expect(result).toHaveText(`1${String.fromCodePoint(0x202f)}250,5`);

      await page.keyboard.type('*2+0.5=');
      await page.getByRole('button', { name: FRENCH_COPY_RESULT_NAME }).click();
      await expect(page.getByText('Copié')).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('2501,5');

      await page.keyboard.press('Escape');
      await page.keyboard.type('6/0=');
      await expect(result).toHaveText('Erreur');
    });
  });
}

test.describe('in English', () => {
  test.use({ locale: ENGLISH_LOCALE });

  test('computes with the keys, named in English, whose decimal key shows a point', async ({
    page
  }) => {
    const result = await openCalculator(page);
    const body = page.getByRole('region', { name: ENGLISH_CALCULATOR_NAME });

    await expect(body.getByRole('button', { name: 'Decimal point' })).toHaveText('.');

    for (const name of ['1', 'Decimal point', '5', 'Multiply', '4', 'Minus', '1', 'Equals']) {
      await body.getByRole('button', { name, exact: true }).click();
    }

    await expect(result).toHaveText('5');
    await expect(body.locator('.e-screen__expr')).toHaveText('1.5 × 4 − 1 =');
  });

  test('copies the result with a point and no comma, and says so', async ({ page }) => {
    const result = await openCalculator(page);

    await page.keyboard.type('1250.75*2=');
    await expect(result).toHaveText('2,501.5');
    await page.getByRole('button', { name: COPY_RESULT_NAME }).click();

    await expect(page.getByText('Copied')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('2501.5');
  });

  test('says « Error » after a division by zero', async ({ page }) => {
    const result = await openCalculator(page);

    await page.keyboard.type('6/0=');

    await expect(result).toHaveText('Error');
    await expect(page.getByRole('button', { name: COPY_RESULT_NAME })).toHaveCount(0);
  });

  test('writes the numbers of the history and of the explanation in English', async ({ page }) => {
    await openCalculator(page);

    await page.keyboard.type('1250.5+2*2=');
    await page.getByRole('button', { name: 'Why this result?' }).click();

    const sheet = page.getByRole('dialog');

    await expect(sheet).toContainText('1,250.5');
    await expect(sheet).toContainText('2,505');
    await expect(sheet).not.toContainText('1250,5');
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);

    await page.getByRole('button', { name: 'History' }).click();

    const row = page.locator('.history-row__summary').first();

    await expect(row).toContainText('1,250.5 + 2 × 2');
    await expect(row).toContainText('2,505');
  });
});
