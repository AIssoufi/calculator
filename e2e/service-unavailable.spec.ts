import { expect, test } from '@playwright/test';
import {
  LANDSCAPE_VIEWPORT,
  NARROW_VIEWPORTS,
  NESTED_UNKNOWN_PATH,
  SERVICE_UNAVAILABLE_PATH,
  SOURCE_CODE_URL,
  VIEWPORTS
} from './constants';
import { checkFooterLinks, findMisplacedUrls, openErrorPageAtNestedPath } from './utils';

// The page of a service unavailable (ErrorServer mockup, design system README « Erreurs »), which
// the Worker serves with a 503 status, at the address asked, when the API or the database fail on
// a navigation (answer to M16). It runs no script (journal J7): « Réessayer » is a link to that
// same address. The tests open the file itself, or serve it at a nested path as the Worker would.

// The built page, and the status it answers with.
const BUILT_PAGE_FILE = 'build/503.html';
const SERVICE_UNAVAILABLE_STATUS = 503;

// The texts of the mockup.
const TITLE = 'Le service est momentanément indisponible';
const SENTENCE =
  'La calculatrice fonctionne quand même. Vos nouveaux calculs sont gardés sur cet appareil et ' +
  'rejoindront votre compte dès que le service revient.';
const OFFLINE_PILL_TEXT = 'Hors ligne';
const CONTINUE_LINK_NAME = 'Continuer hors ligne';
const RETRY_LINK_NAME = 'Réessayer';
const ERROR_CODE_TEXT = "Code d'erreur 503 · à donner si vous signalez le problème sur GitHub.";
const REPORT_LINK_NAME = 'signalez le problème sur GitHub';
const ISSUES_URL = `${SOURCE_CODE_URL}/issues`;

// The stylesheet of the page, shared with the not found page.
const STYLESHEET_PATTERN = /^\/assets\/error-pages-[^/]+\.css$/;

// An address with a query, which « Réessayer » must keep as it is.
const ADDRESS_WITH_QUERY = `${SERVICE_UNAVAILABLE_PATH}?from=history`;

// The color of glow-cyan, the focus of the design system, as the computed box-shadow writes it,
// and the outline that forced colors draw around a part whose glow they remove.
const CYAN_GLOW_PATTERN = /rgba\(46, 242, 255, /;
const FORCED_OUTLINE_STYLE = 'solid';

test('is built, in French, and kept out of search results', async ({ page }) => {
  const response = await page.goto(SERVICE_UNAVAILABLE_PATH);

  expect(response?.ok(), `${SERVICE_UNAVAILABLE_PATH} is in the build`).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page).toHaveTitle('Service indisponible | Calculatrice');
});

test('says what happened and that the calculator still works, offline', async ({ page }) => {
  await page.goto(SERVICE_UNAVAILABLE_PATH);

  await expect(page.getByRole('banner')).toContainText('Calculatrice');
  await expect(page.getByRole('banner').getByText(OFFLINE_PILL_TEXT)).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
  await expect(page.getByRole('main').getByText(SENTENCE)).toBeVisible();
});

test('continues offline on the calculator', async ({ page }) => {
  await page.goto(SERVICE_UNAVAILABLE_PATH);

  const continueLink = page.getByRole('link', { name: CONTINUE_LINK_NAME });

  await expect(continueLink).toHaveAttribute('href', '/');

  await continueLink.click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('status')).toBeVisible();
});

test('tries the same address again, its query included', async ({ page }) => {
  let pageRequestCount = 0;

  page.on('request', request => {
    pageRequestCount += new URL(request.url()).pathname === SERVICE_UNAVAILABLE_PATH ? 1 : 0;
  });
  await page.goto(ADDRESS_WITH_QUERY);

  const retryLink = page.getByRole('link', { name: RETRY_LINK_NAME });
  const address = page.url();

  expect(await retryLink.evaluate(link => (link as HTMLAnchorElement).href)).toBe(address);

  await retryLink.click();

  await expect.poll(() => pageRequestCount, 'the requests of the page').toBe(2);
  await expect(page).toHaveURL(address);
});

test('gives its error code, with the link to report the problem', async ({ page }) => {
  await page.goto(SERVICE_UNAVAILABLE_PATH);

  const errorCode = page.getByRole('main').getByText("Code d'erreur 503");

  await expect(errorCode).toHaveText(ERROR_CODE_TEXT);
  await expect(errorCode.getByRole('link', { name: REPORT_LINK_NAME })).toHaveAttribute(
    'href',
    ISSUES_URL
  );
});

test('links to the project, its source code, then its author, the last stop of Tab', async ({
  page
}) => {
  await page.goto(SERVICE_UNAVAILABLE_PATH);

  await checkFooterLinks(page);
});

test('runs no script and loads its files from the root of the site at any address', async ({
  page
}) => {
  const { requestedUrls, linkedUrls } = await openErrorPageAtNestedPath({
    page,
    builtFile: BUILT_PAGE_FILE,
    status: SERVICE_UNAVAILABLE_STATUS
  });
  const { origin } = new URL(page.url());
  const retryHref = await page
    .getByRole('link', { name: RETRY_LINK_NAME })
    .evaluate(link => (link as HTMLAnchorElement).href);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
  await expect(page.locator('script')).toHaveCount(0);
  expect(findMisplacedUrls({ urls: requestedUrls, origin }), 'the files requested').toEqual([]);
  expect(findMisplacedUrls({ urls: linkedUrls, origin }), 'the files linked').toEqual([]);
  expect(
    requestedUrls.map(url => url.pathname),
    'the stylesheet'
  ).toContainEqual(expect.stringMatching(STYLESHEET_PATTERN));
  expect(new URL(retryHref).pathname, 'the address « Réessayer » opens').toBe(NESTED_UNKNOWN_PATH);
});

test('shows the keyboard focus on each way out with the cyan glow', async ({ page }) => {
  await page.goto(SERVICE_UNAVAILABLE_PATH);

  for (const name of [CONTINUE_LINK_NAME, RETRY_LINK_NAME]) {
    const link = page.getByRole('link', { name });

    await page.keyboard.press('Tab');

    await expect(link).toBeFocused();
    await expect(link, name).toHaveCSS('box-shadow', CYAN_GLOW_PATTERN);
  }
});

test('outlines its tile and its pill in forced colors, which remove their glow', async ({
  page
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(SERVICE_UNAVAILABLE_PATH);

  await expect(page.locator('.error-page__icon')).toHaveCSS('outline-style', FORCED_OUTLINE_STYLE);
  await expect(page.getByRole('banner').getByText(OFFLINE_PILL_TEXT)).toHaveCSS(
    'outline-style',
    FORCED_OUTLINE_STYLE
  );
});

for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT, ...NARROW_VIEWPORTS]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('fits the width of the window and shows both ways out', async ({ page }) => {
      await page.goto(SERVICE_UNAVAILABLE_PATH);

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      expect(scrollWidth, 'the page width').toBeLessThanOrEqual(viewport.width);

      for (const name of [CONTINUE_LINK_NAME, RETRY_LINK_NAME]) {
        const link = page.getByRole('link', { name });

        await link.scrollIntoViewIfNeeded();
        await expect(link, name).toBeInViewport({ ratio: 1 });
      }
    });
  });
}
