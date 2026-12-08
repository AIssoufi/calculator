import { expect, test } from '@playwright/test';
import {
  LANDSCAPE_VIEWPORT,
  NARROW_VIEWPORTS,
  NOT_FOUND_PATH,
  SOURCE_CODE_URL,
  VIEWPORTS
} from './constants';
import { findMisplacedUrls, openErrorPageAtNestedPath } from './utils';

// The page that Cloudflare serves, with a 404 status, for every path that matches no file of the
// build (Error404 mockup, design system README « Erreurs »): the screen of the calculator in
// error, a title, a sentence and a way back. `vite preview` has no such fallback, so most tests
// open the file itself, and one serves it at a nested unknown path.

// The built page, which Cloudflare serves at any depth of path.
const BUILT_NOT_FOUND_FILE = 'build/404.html';
const NOT_FOUND_STATUS = 404;

// The texts of the mockup, with the sentence of the answer to I21.
const TITLE = "Cette page n'existe pas";
const SENTENCE = "L'adresse est peut-être mal recopiée. Votre historique, lui, est intact.";
const HOME_LINK_NAME = 'Ouvrir la calculatrice';
const SCREEN_EXPRESSION = 'page ÷ 0 =';
const SCREEN_RESULT = '404';

// The stylesheet of the page, which the build names after its source, and the folder of the fonts.
const STYLESHEET_PATTERN = /^\/assets\/error-pages-[^/]+\.css$/;
const FONTS_FOLDER = '/fonts/';

// The background photo of the former page, which left the site with it (E16).
const BACKGROUND_IMAGE_PATH = '/images/bg.jpg';

// The color of glow-cyan, the focus of the design system, as the computed box-shadow writes it,
// and the outline that forced colors draw around a part whose glow they remove.
const CYAN_GLOW_PATTERN = /rgba\(46, 242, 255, /;
const FORCED_OUTLINE_STYLE = 'solid';

test('is built, in French, and kept out of search results', async ({ page }) => {
  const response = await page.goto(NOT_FOUND_PATH);

  expect(response?.ok(), `${NOT_FOUND_PATH} is in the build`).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page).toHaveTitle('Page introuvable | Calculatrice');
});

test('says what happened and what is safe, under the logo', async ({ page }) => {
  await page.goto(NOT_FOUND_PATH);

  await expect(page.getByRole('banner')).toHaveText('Calculatrice');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
  await expect(page.getByRole('main').getByText(SENTENCE)).toBeVisible();
});

test('shows the error on the screen of the calculator, which screen readers skip', async ({
  page
}) => {
  await page.goto(NOT_FOUND_PATH);

  const screen = page.locator('.e-screen.is-error');

  await expect(screen).toBeVisible();
  await expect(screen.locator('.e-screen__expr')).toHaveText(SCREEN_EXPRESSION);
  await expect(screen.locator('.e-screen__result')).toHaveText(SCREEN_RESULT);
  await expect(screen).toHaveAttribute('aria-hidden', 'true');
});

test('leads back to the calculator', async ({ page }) => {
  await page.goto(NOT_FOUND_PATH);

  const homeLink = page.getByRole('link', { name: HOME_LINK_NAME });

  await expect(homeLink).toHaveAttribute('href', '/');

  await homeLink.click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('status')).toBeVisible();
});

test('links to its source code on GitHub', async ({ page }) => {
  await page.goto(NOT_FOUND_PATH);

  await expect(
    page.getByRole('contentinfo').getByRole('link', { name: 'Code source sur GitHub' })
  ).toHaveAttribute('href', SOURCE_CODE_URL);
});

test('runs no script and loads its files from the root of the site at a nested unknown path', async ({
  page
}) => {
  const { requestedUrls, linkedUrls } = await openErrorPageAtNestedPath({
    page,
    builtFile: BUILT_NOT_FOUND_FILE,
    status: NOT_FOUND_STATUS
  });
  const { origin } = new URL(page.url());
  const requestedPaths = requestedUrls.map(url => url.pathname);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
  await expect(page.locator('script')).toHaveCount(0);
  expect(findMisplacedUrls({ urls: requestedUrls, origin }), 'the files requested').toEqual([]);
  expect(findMisplacedUrls({ urls: linkedUrls, origin }), 'the files linked').toEqual([]);
  expect(requestedPaths, 'the stylesheet').toContainEqual(
    expect.stringMatching(STYLESHEET_PATTERN)
  );
  expect(
    requestedPaths.some(requestedPath => requestedPath.startsWith(FONTS_FOLDER)),
    'a font of the site is loaded'
  ).toBe(true);
  expect(requestedPaths, 'the former background photo').not.toContain(BACKGROUND_IMAGE_PATH);
});

test('shows the keyboard focus on its button with the cyan glow', async ({ page }) => {
  await page.goto(NOT_FOUND_PATH);

  const homeLink = page.getByRole('link', { name: HOME_LINK_NAME });

  await page.keyboard.press('Tab');

  await expect(homeLink).toBeFocused();
  await expect(homeLink).toHaveCSS('box-shadow', CYAN_GLOW_PATTERN);
});

test('outlines its screen in forced colors, which remove its glow', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(NOT_FOUND_PATH);

  await expect(page.locator('.e-screen')).toHaveCSS('outline-style', FORCED_OUTLINE_STYLE);
});

for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT, ...NARROW_VIEWPORTS]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('fits the width of the window and shows the way back', async ({ page }) => {
      await page.goto(NOT_FOUND_PATH);

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const homeLink = page.getByRole('link', { name: HOME_LINK_NAME });

      expect(scrollWidth, 'the page width').toBeLessThanOrEqual(viewport.width);
      await homeLink.scrollIntoViewIfNeeded();
      await expect(homeLink).toBeInViewport({ ratio: 1 });
    });
  });
}
