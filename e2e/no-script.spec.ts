import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { VIEWPORTS } from './constants';
import { readTokenColor } from './utils';

// The message of the `<noscript>` element of index.html, the only text of the page when the
// browser runs no script.
const NO_SCRIPT_MESSAGE = 'Activez JavaScript pour utiliser la calculatrice.';

// The elements of the message and of the heading of the page, hidden as the one of the app.
// Playwright leaves the content of `<noscript>` out of the text it matches, so `getByText` never
// finds them: the tests look for their tags.
const NO_SCRIPT_SELECTOR = 'noscript p';
const NO_SCRIPT_HEADING_SELECTOR = 'noscript h1';

// The heading of the page, the name of the app, as the header of the app writes it.
const PAGE_HEADING = 'Calculatrice';

// The rules of WCAG 2.0, 2.1 and 2.2 at levels A and AA, with the best practices of axe, as in
// `accessibility.spec.ts`.
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

// The scripts of the built page, and the module preloads Vite adds for them.
const SCRIPT_PATTERN = /<script\b[^>]*>[\s\S]*?<\/script>/g;
const MODULE_PRELOAD_PATTERN = /<link\b[^>]*rel="modulepreload"[^>]*>/g;

// A `<noscript>` element, whose content is the first group.
const NO_SCRIPT_PATTERN = /<noscript>([\s\S]*?)<\/noscript>/g;

/**
 * Rewrites a page as a browser without JavaScript shows it, for a browser that runs scripts.
 *
 * @param html - The page, as the server sends it.
 * @returns The page without its scripts, with the content of each `<noscript>` in its place.
 */
const showAsWithoutScript = (html: string): string =>
  html
    .replace(SCRIPT_PATTERN, '')
    .replace(MODULE_PRELOAD_PATTERN, '')
    .replace(NO_SCRIPT_PATTERN, '$1');

test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  test('asks in French to turn JavaScript on', async ({ page }) => {
    await page.goto('/');

    const message = page.locator(NO_SCRIPT_SELECTOR);

    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator(NO_SCRIPT_HEADING_SELECTOR)).toHaveText(PAGE_HEADING);
    await expect(message).toBeVisible();
    await expect(message).toHaveText(NO_SCRIPT_MESSAGE);
  });

  test('writes the message in white ink on the darkest background', async ({ page }) => {
    await page.goto('/');

    const message = page.locator(NO_SCRIPT_SELECTOR);
    const ink = await readTokenColor({ page, token: '--ink' });
    const background = await readTokenColor({ page, token: '--bg-000' });

    await expect(message).toHaveCSS('color', ink);
    await expect(page.locator('html')).toHaveCSS('background-color', background);
  });
});

// axe runs its script in the page, which a page without JavaScript never answers. These tests give
// a page with JavaScript the built index.html as a browser without it shows it: no script of the
// app, and the content of `<noscript>` in its place.
test.describe('as a browser without JavaScript shows it', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('/', async route => {
      const response = await route.fetch();

      await route.fulfill({ response, body: showAsWithoutScript(await response.text()) });
    });
  });

  for (const viewport of VIEWPORTS) {
    test(`has no axe violation at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/');
      await expect(page.getByText(NO_SCRIPT_MESSAGE)).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();

      expect(violations.map(({ id, nodes }) => `${id}: ${nodes.length}`)).toEqual([]);
    });
  }
});

test('hides the message when JavaScript runs', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toBeVisible();

  await expect(page.locator('noscript')).toBeHidden();
});
