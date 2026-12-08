import { expect, test, type Page } from '@playwright/test';
import { SECURITY_HEADERS } from '../worker/constants';
import { SHARED_VAT_ADDRESS } from './constants';
import { readImageSize } from './utils';

// The production site, which the canonical link, `og:url` and `og:image` name in every build,
// previews included.
const SITE_URL = 'https://calculator.issoufi.fr/';

// The values that the link previews need: a website, in French, shown as a large image card by X.
const OG_TYPE = 'website';
const OG_LOCALE = 'fr_FR';
const PAGE_LANGUAGE = 'fr';
const TWITTER_CARD = 'summary_large_image';

// The image of the large card: a PNG of 1200 × 630 (1.91:1), light enough for the messaging apps,
// which skip an image over about 300 KB.
const OG_IMAGE_TYPE = 'image/png';
const OG_IMAGE_SIZE = '1200x630';
const MAX_OG_IMAGE_BYTES = 300_000;

const CONTENT_TYPE_HEADER = 'content-type';
const CANONICAL_LINK_SELECTOR = 'link[rel="canonical"]';

// The separator of the thousands on screen, the narrow no-break space U+202F, as in `1 250`.
const THOUSANDS_SEPARATOR = String.fromCodePoint(0x202f);

// The text alternative of the image of the card, which writes the calculation of the capture as
// the screen does.
const OG_IMAGE_ALT = `La calculatrice néon affiche 1${THOUSANDS_SEPARATOR}250 × 12 % = 150, et son historique garde le calcul.`;

// The calculation of the shared link of the Share mockup, as its preview titles it, the thousands
// apart with a narrow space.
const VAT_TITLE = `1${THOUSANDS_SEPARATOR}250 × 12 % = 150`;

// The tags of the card of the site that the preview of a shared link keeps: its image, with its
// text, and its description.
const SITE_CARD_KEYS = ['og:image', 'og:image:alt', 'og:description'];

// The tags that the preview of a shared link sets.
const PREVIEW_KEYS = ['og:title', 'og:url'];

// Shared links whose calculation does not read, which keep the card of the site: one cut short,
// one without a result, and one without `c`.
const LINKS_WITHOUT_PREVIEW = ['/?c=1250x', '/?c=1/0', '/?n=TVA'];

/** Parameters of {@link readMeta}. */
interface ReadMetaParams {
  /** The page of the test, open on the app. */
  page: Page;
  /** The `property` of an Open Graph tag, such as `og:title`, or the `name` of another one. */
  key: string;
}

// Gives the content of the meta tag of the page that has this property or this name. A missing
// tag, or one written twice, fails at once, rather than after the timeout of the test.
const readMeta = async ({ page, key }: ReadMetaParams) => {
  const meta = page.locator(`meta[property="${key}"], meta[name="${key}"]`);

  await expect(meta, `the ${key} tag of the page`).toHaveCount(1);

  return (await meta.getAttribute('content')) ?? '';
};

// The crawlers of the link previews run no script: the tags must be in the page as it is served.
test.describe('as a crawler reads the page, without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('names the production site as the canonical address of the page', async ({ page }) => {
    await page.goto('/');

    const canonicalLink = page.locator(CANONICAL_LINK_SELECTOR);

    await expect(canonicalLink, 'the canonical link of the page').toHaveCount(1);
    await expect(canonicalLink).toHaveAttribute('href', SITE_URL);
    expect(await readMeta({ page, key: 'og:url' }), 'the og:url tag').toBe(SITE_URL);
  });

  test('describes the page to the link previews in its own language', async ({ page }) => {
    await page.goto('/');

    const title = await page.title();
    const description = await readMeta({ page, key: 'description' });

    expect(title, 'the title of the page').not.toBe('');
    expect(description, 'the description of the page').not.toBe('');
    await expect(page.locator('html')).toHaveAttribute('lang', PAGE_LANGUAGE);
    expect(await readMeta({ page, key: 'og:type' })).toBe(OG_TYPE);
    expect(await readMeta({ page, key: 'og:locale' })).toBe(OG_LOCALE);
    expect(await readMeta({ page, key: 'og:title' }), 'og:title, as the title').toBe(title);
    expect(await readMeta({ page, key: 'og:description' }), 'og:description').toBe(description);
    expect(await readMeta({ page, key: 'twitter:card' })).toBe(TWITTER_CARD);
  });

  test('gives the image of the card an absolute address and its text alternative', async ({
    page
  }) => {
    await page.goto('/');

    const imageUrl = await readMeta({ page, key: 'og:image' });

    expect(new URL(imageUrl).origin, 'the site of og:image').toBe(new URL(SITE_URL).origin);
    expect(await readMeta({ page, key: 'og:image:type' })).toBe(OG_IMAGE_TYPE);
    expect(await readMeta({ page, key: 'og:image:alt' }), 'og:image:alt').toBe(OG_IMAGE_ALT);
  });

  test('titles a shared link with its calculation, the image of the site kept', async ({
    page,
    baseURL
  }) => {
    await page.goto('/');

    const siteTitle = await page.title();
    const siteCard = await Promise.all(SITE_CARD_KEYS.map(key => readMeta({ page, key })));

    await page.goto(SHARED_VAT_ADDRESS);

    expect(await readMeta({ page, key: 'og:title' }), 'og:title').toBe(VAT_TITLE);
    expect(await readMeta({ page, key: 'twitter:title' }), 'twitter:title').toBe(VAT_TITLE);
    expect(await readMeta({ page, key: 'og:url' }), 'og:url').toBe(
      new URL(SHARED_VAT_ADDRESS, baseURL).href
    );
    expect(await Promise.all(SITE_CARD_KEYS.map(key => readMeta({ page, key })))).toEqual(siteCard);
    await expect(page.locator(CANONICAL_LINK_SELECTOR)).toHaveAttribute('href', SITE_URL);
    expect(await page.title(), 'the title of the page').toBe(siteTitle);
  });

  for (const pathname of LINKS_WITHOUT_PREVIEW) {
    test(`keeps the card of the site for ${pathname}`, async ({ page }) => {
      await page.goto('/');

      const siteTags = await Promise.all(PREVIEW_KEYS.map(key => readMeta({ page, key })));

      await page.goto(pathname);

      expect(await Promise.all(PREVIEW_KEYS.map(key => readMeta({ page, key })))).toEqual(siteTags);
    });
  }
});

test('serves the page of a shared link under the security headers of the site', async ({
  request
}) => {
  for (const pathname of [SHARED_VAT_ADDRESS, ...LINKS_WITHOUT_PREVIEW]) {
    const response = await request.get(pathname);

    expect(response.status(), pathname).toBe(200);

    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(response.headers()[name.toLowerCase()], `${name} of ${pathname}`).toBe(value);
    }
  }
});

// og:image names the production site, which only gets the image of a pull request once it is
// merged: the test asks the build for the same path.
test('builds the image of the card at the size and the type its tags declare', async ({
  page,
  request
}) => {
  await page.goto('/');

  const imagePath = new URL(await readMeta({ page, key: 'og:image' })).pathname;
  const declaredSize = [
    await readMeta({ page, key: 'og:image:width' }),
    await readMeta({ page, key: 'og:image:height' })
  ].join('x');
  const response = await request.get(imagePath);

  expect(response.ok(), `${imagePath} is in the build`).toBe(true);
  expect(response.headers()[CONTENT_TYPE_HEADER], `the media type of ${imagePath}`).toContain(
    await readMeta({ page, key: 'og:image:type' })
  );
  expect((await response.body()).length, `the bytes of ${imagePath}`).toBeLessThanOrEqual(
    MAX_OG_IMAGE_BYTES
  );
  expect(declaredSize, 'the size that og:image:width and og:image:height declare').toBe(
    OG_IMAGE_SIZE
  );
  expect(await readImageSize({ page, url: imagePath }), `the size of ${imagePath}`).toBe(
    declaredSize
  );
});
