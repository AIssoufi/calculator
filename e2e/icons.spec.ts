import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

// The sizes of the icons that Chrome needs to install the app and to draw it on a home screen.
const INSTALL_ICON_SIZES = ['192x192', '512x512'];
const PNG_TYPE = 'image/png';
const ANY_PURPOSE = 'any';
const MASKABLE_PURPOSE = 'maskable';

// The size of the icon that iOS puts on its home screen.
const APPLE_TOUCH_ICON_SIZE = '180x180';

// The path that the installed app opens on: Cloudflare Pages redirects `/index.html` to it, so a
// start on `/index.html` would open on a redirect.
const START_PATH = '/';
// The path that browsers know the app by. Without an `id`, they took the former `start_url`, so
// keeping it lets the existing installs take the new one instead of being another app.
const APP_ID_PATH = '/index.html';
const HTTP_OK = 200;

const MANIFEST_LINK_SELECTOR = 'link[rel="manifest"]';
const APPLE_TOUCH_ICON_LINK_SELECTOR = 'link[rel="apple-touch-icon"]';

// The vector favicon, which browsers prefer to the ICO file, and the media type it is served with.
const SVG_TYPE = 'image/svg+xml';
const SVG_FAVICON_LINK_SELECTOR = `link[rel="icon"][type="${SVG_TYPE}"]`;
const CONTENT_TYPE_HEADER = 'content-type';
// The favicon links that declare the size of their image.
const SIZED_FAVICON_LINK_SELECTOR = 'link[rel="icon"][sizes]';

// The pages of the site, which share their icons and the color of the browser chrome.
const PAGE_PATHS = ['/', '/404.html'];
const THEME_COLOR_META_SELECTOR = 'meta[name="theme-color"]';

// The darkest background of the design system, which the browser chrome, the splash screen of the
// installed app and the full-bleed icons take.
const BACKGROUND_TOKEN = '--bg-000';

// The size of the PNG icon that the browser draws with its own mask, or as it is.
const LARGE_ICON_SIZE = '512x512';

// The opacity of a pixel, from transparent to opaque, as a canvas reads it.
const TRANSPARENT_ALPHA = 0;
const OPAQUE_ALPHA = 255;
// The gap allowed on each channel between a corner of an icon and the background token: the
// icons are drawn with a gradient, which moves the corner by a level from the token.
const CHANNEL_TOLERANCE = 2;
// The channels of a `#rrggbb` color, as base-16 pairs.
const HEX_COLOR_PATTERN = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i;
const HEX_RADIX = 16;

/** An entry of the `icons` list of the web app manifest. */
interface ManifestIcon {
  /** Path of the image, relative to the manifest. */
  src: string;
  /** Space-separated sizes of the image, such as `192x192`. */
  sizes: string;
  /** Media type of the image. */
  type?: string;
  /** Space-separated purposes of the image; `any` when absent. */
  purpose?: string;
}

/** The members of the web app manifest that the tests read. */
interface Manifest {
  /** The icons that the browser installs the app with. */
  icons: ManifestIcon[];
  /** The page that the installed app opens on, relative to the manifest. */
  start_url?: string;
  /** The identity of the installed app, relative to the origin of the start URL. */
  id?: string;
  /** The color of the title bar of the installed app. */
  theme_color?: string;
  /** The color of the splash screen of the installed app. */
  background_color?: string;
}

/** A fetched manifest with its own absolute URL. */
interface FetchedManifest {
  /** The content of the manifest. */
  manifest: Manifest;
  /** Absolute URL of the manifest, which its relative URLs resolve against. */
  manifestUrl: string;
}

/** A manifest icon with the absolute URL of its image. */
interface ManifestIconWithUrl extends ManifestIcon {
  /** Absolute URL of the image, resolved against the manifest. */
  url: string;
}

interface ReadLinkedUrlParams {
  /** The page of the test. */
  page: Page;
  /** Selector of the `link` element to read. */
  selector: string;
}

interface ReadManifestParams {
  /** The page of the test. */
  page: Page;
  /** The request context of the test, which fetches the manifest. */
  request: APIRequestContext;
}

interface ReadImageSizeParams {
  /** The page of the test, which decodes the image. */
  page: Page;
  /** Absolute URL of the image. */
  url: string;
}

interface ReadCornerColorParams {
  /** The page of the test, which decodes the image and draws it on a canvas. */
  page: Page;
  /** Absolute URL of the image. */
  url: string;
}

/** A color of a canvas, as its red, green, blue and alpha channels, from 0 to 255. */
type Rgba = [number, number, number, number];

interface IsNearColorParams {
  /** The color read in an image. */
  color: Rgba;
  /** The expected color, as `#rrggbb`. */
  hexColor: string;
}

/** Whether Chrome may show an icon as it is, which a purpose without `any` forbids. */
const hasAnyPurpose = (icon: ManifestIcon) =>
  (icon.purpose ?? ANY_PURPOSE).split(' ').includes(ANY_PURPOSE);

/** Whether an icon is a PNG image of the large size, shown as it is or masked. */
const isLargePngIcon = (icon: ManifestIcon) =>
  icon.type === PNG_TYPE && icon.sizes === LARGE_ICON_SIZE;

// Opens the app and returns the absolute URL of a link of its page, resolved as the browser does.
// A missing link fails at once, rather than after the timeout of the test.
const readLinkedUrl = async ({ page, selector }: ReadLinkedUrlParams) => {
  await page.goto('/');

  const link = page.locator(selector);

  await expect(link, `the ${selector} of the page`).toHaveCount(1);

  return link.evaluate(element => (element as HTMLLinkElement).href);
};

// Fetches the manifest that the page links and returns it with its URL.
const readManifest = async ({ page, request }: ReadManifestParams): Promise<FetchedManifest> => {
  const manifestUrl = await readLinkedUrl({ page, selector: MANIFEST_LINK_SELECTOR });
  const response = await request.get(manifestUrl);

  expect(response.ok(), `${manifestUrl} is served`).toBe(true);

  return { manifest: (await response.json()) as Manifest, manifestUrl };
};

// Fetches the manifest that the page links and returns its icons.
const readManifestIcons = async (params: ReadManifestParams): Promise<ManifestIconWithUrl[]> => {
  const { manifest, manifestUrl } = await readManifest(params);

  return manifest.icons.map(icon => ({ ...icon, url: new URL(icon.src, manifestUrl).href }));
};

// Decodes the image in the page and returns its size as the manifest writes it.
const readImageSize = ({ page, url }: ReadImageSizeParams) =>
  page.evaluate(async imageUrl => {
    const image = new Image();

    image.src = imageUrl;
    await image.decode();

    return `${image.naturalWidth}x${image.naturalHeight}`;
  }, url);

// Decodes the image in the page and returns the color of its top left pixel.
const readCornerColor = ({ page, url }: ReadCornerColorParams) =>
  page.evaluate(async imageUrl => {
    const image = new Image();

    image.src = imageUrl;
    await image.decode();

    const canvas = document.createElement('canvas');

    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    const context = canvas.getContext('2d');

    context?.drawImage(image, 0, 0);

    return [...(context?.getImageData(0, 0, 1, 1).data ?? [])] as Rgba;
  }, url);

// Opens the app and returns the background token of the design system, as `#rrggbb`.
const readBackgroundToken = async (page: Page) => {
  await page.goto('/');

  return page.evaluate(
    token => getComputedStyle(document.documentElement).getPropertyValue(token).trim(),
    BACKGROUND_TOKEN
  );
};

/** Whether an opaque color is within CHANNEL_TOLERANCE of a `#rrggbb` color on each channel. */
const isNearColor = ({ color, hexColor }: IsNearColorParams) => {
  const hexMatch = HEX_COLOR_PATTERN.exec(hexColor);
  const [red, green, blue, alpha] = color;

  if (!hexMatch || alpha !== OPAQUE_ALPHA) {
    return false;
  }

  const expectedChannels = hexMatch.slice(1).map(pair => Number.parseInt(pair, HEX_RADIX));

  return [red, green, blue].every(
    (channel, index) => Math.abs(channel - expectedChannels[index]) <= CHANNEL_TOLERANCE
  );
};

test('lists a PNG icon of each install size and a maskable one', async ({ page, request }) => {
  const icons = await readManifestIcons({ page, request });
  const pngIcons = icons.filter(icon => icon.type === PNG_TYPE);

  for (const size of INSTALL_ICON_SIZES) {
    expect(
      pngIcons.map(icon => icon.sizes),
      'the sizes of the PNG icons'
    ).toContain(size);
  }

  expect(pngIcons.some(hasAnyPurpose), 'a PNG icon that Chrome installs with').toBe(true);
  expect(
    pngIcons.map(icon => icon.purpose),
    'the purposes of the PNG icons'
  ).toContain(MASKABLE_PURPOSE);
});

// Chrome DevTools warns about every declared size that differs from the decoded one, and decodes
// an ICO file at its largest size only, so each icon declares that single size.
test('serves each icon of the manifest at the size it declares', async ({ page, request }) => {
  const icons = await readManifestIcons({ page, request });

  expect(icons.length, 'the number of icons').toBeGreaterThan(0);

  for (const icon of icons) {
    const size = await readImageSize({ page, url: icon.url });

    expect(icon.sizes, `the sizes declared for ${icon.src}`).toBe(size);
  }
});

// The members resolve as browsers resolve them, so an absent or empty one resolves to the manifest
// itself or to the root of the site, which fails the comparisons below.
test('starts the installed app on the root of the site, without a redirect', async ({
  page,
  request
}) => {
  const { manifest, manifestUrl } = await readManifest({ page, request });
  const startUrl = new URL(manifest.start_url ?? '', manifestUrl).href;
  const appIdUrl = new URL(manifest.id ?? '', new URL(startUrl).origin).href;

  expect(startUrl, 'the start_url of the manifest').toBe(new URL(START_PATH, manifestUrl).href);
  expect(appIdUrl, 'the id of the manifest').toBe(new URL(APP_ID_PATH, manifestUrl).href);

  const response = await request.get(startUrl, { maxRedirects: 0 });

  expect(response.status(), `the status of ${startUrl}`).toBe(HTTP_OK);
});

test('links an Apple touch icon of the size iOS uses', async ({ page }) => {
  const url = await readLinkedUrl({ page, selector: APPLE_TOUCH_ICON_LINK_SELECTOR });

  expect(await readImageSize({ page, url })).toBe(APPLE_TOUCH_ICON_SIZE);
});

// A browser crops a maskable icon to its own shape, so an icon shown as it is cannot be the same
// file: its rounded corners would be cut, or the maskable one would show its square background.
test('keeps the large icon shown as it is apart from the maskable one', async ({
  page,
  request
}) => {
  const largeIcons = (await readManifestIcons({ page, request })).filter(isLargePngIcon);
  const anyIcons = largeIcons.filter(hasAnyPurpose);
  const maskableIcons = largeIcons.filter(icon => icon.purpose === MASKABLE_PURPOSE);

  expect(anyIcons, 'the large icons shown as they are').toHaveLength(1);
  expect(maskableIcons, 'the large maskable icons').toHaveLength(1);
  expect(anyIcons[0].src).not.toBe(maskableIcons[0].src);
});

// The icons shown as they are keep their rounded corners on any background. The maskable icon and
// the Apple touch icon fill their square, which iOS would otherwise fill with black.
test('draws each icon on the background its use needs', async ({ page, request }) => {
  const backgroundToken = await readBackgroundToken(page);
  const icons = (await readManifestIcons({ page, request })).filter(icon => icon.type === PNG_TYPE);
  const appleTouchIconUrl = await readLinkedUrl({ page, selector: APPLE_TOUCH_ICON_LINK_SELECTOR });

  for (const icon of icons) {
    const color = await readCornerColor({ page, url: icon.url });
    const isFullBleed = icon.purpose === MASKABLE_PURPOSE;

    if (isFullBleed) {
      expect(isNearColor({ color, hexColor: backgroundToken }), `the corner of ${icon.src}`).toBe(
        true
      );
    } else {
      const [, , , alpha] = color;

      expect(alpha, `the opacity of the corner of ${icon.src}`).toBe(TRANSPARENT_ALPHA);
    }
  }

  const appleTouchIconColor = await readCornerColor({ page, url: appleTouchIconUrl });

  expect(
    isNearColor({ color: appleTouchIconColor, hexColor: backgroundToken }),
    'the corner of the Apple touch icon'
  ).toBe(true);
});

test('links a vector favicon, served as SVG', async ({ page, request }) => {
  const url = await readLinkedUrl({ page, selector: SVG_FAVICON_LINK_SELECTOR });
  const response = await request.get(url);

  expect(response.ok(), `${url} is served`).toBe(true);
  expect(response.headers()[CONTENT_TYPE_HEADER], `the media type of ${url}`).toContain(SVG_TYPE);
  expect(await readImageSize({ page, url }), 'the SVG favicon decodes').toMatch(/^\d+x\d+$/);
});

test('serves each favicon at the size its link declares', async ({ page }) => {
  await page.goto('/');

  const sizedLinks = await page.locator(SIZED_FAVICON_LINK_SELECTOR).evaluateAll(links =>
    links.map(link => ({
      url: (link as HTMLLinkElement).href,
      sizes: link.getAttribute('sizes') ?? ''
    }))
  );

  expect(sizedLinks.length, 'the number of sized favicons').toBeGreaterThan(0);

  for (const { url, sizes } of sizedLinks) {
    expect(sizes, `the sizes declared for ${url}`).toBe(await readImageSize({ page, url }));
  }
});

test('colors the browser and the splash screen with the page background', async ({
  page,
  request
}) => {
  const backgroundToken = await readBackgroundToken(page);
  const { manifest } = await readManifest({ page, request });

  expect(backgroundToken, `the ${BACKGROUND_TOKEN} token`).toMatch(HEX_COLOR_PATTERN);
  expect(manifest.theme_color?.toLowerCase(), 'the theme_color of the manifest').toBe(
    backgroundToken.toLowerCase()
  );
  expect(manifest.background_color?.toLowerCase(), 'the background_color of the manifest').toBe(
    backgroundToken.toLowerCase()
  );

  for (const pagePath of PAGE_PATHS) {
    await page.goto(pagePath);

    const themeColor = await page.locator(THEME_COLOR_META_SELECTOR).getAttribute('content');

    expect(themeColor?.toLowerCase(), `the theme color of ${pagePath}`).toBe(
      backgroundToken.toLowerCase()
    );
  }
});
