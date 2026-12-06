import { expect, test, type Page } from '@playwright/test';

// The families of the design system and the weights that its typography tokens use, each served
// by the site as a woff2 file of public/fonts/ (decision 0019).
const FONT_FACES = [
  { family: 'Chakra Petch', weight: '400', path: '/fonts/chakra-petch/chakra-petch-400.woff2' },
  { family: 'Chakra Petch', weight: '500', path: '/fonts/chakra-petch/chakra-petch-500.woff2' },
  { family: 'Chakra Petch', weight: '600', path: '/fonts/chakra-petch/chakra-petch-600.woff2' },
  { family: 'Sora', weight: '400', path: '/fonts/sora/sora-400-600.woff2' },
  { family: 'Sora', weight: '500', path: '/fonts/sora/sora-400-600.woff2' },
  { family: 'Sora', weight: '600', path: '/fonts/sora/sora-400-600.woff2' },
  {
    family: 'JetBrains Mono',
    weight: '400',
    path: '/fonts/jetbrains-mono/jetbrains-mono-400.woff2'
  }
];

// The family of the interface, which the whole page takes.
const INTERFACE_FAMILY = 'Sora';

// The separator of the families of a `font-family` value, and the quotes around a family name,
// which the browser writes or leaves out.
const FAMILY_SEPARATOR = ',';
const QUOTES_PATTERN = /['"]/g;

// The size at which the tests ask for a font: any size loads the same file.
const FONT_SIZE = '16px';

// Status of a font face that the browser has downloaded and decoded.
const LOADED_STATUS = 'loaded';

// The calculation that the test types, so that the page shows a result in its fonts.
const TYPED_KEYS = '1234.5*6=';

// Opens the calculator and returns the list that collects the URL of every request of the page.
const openCalculator = async (page: Page) => {
  const requestedUrls: string[] = [];

  page.on('request', request => requestedUrls.push(request.url()));
  await page.goto('/');
  await expect(page.getByRole('status')).toBeVisible();

  return requestedUrls;
};

test('loads the three families from the site only', async ({ page, baseURL }) => {
  const requestedUrls = await openCalculator(page);

  await page.keyboard.type(TYPED_KEYS);

  // The calculator draws the three families, but not every weight: the test asks for every face,
  // as the next screens will, so that the browser downloads each file.
  const statuses = await page.evaluate(
    ({ fontFaces, fontSize }) =>
      Promise.all(
        fontFaces.map(async ({ family, weight }) => {
          const [fontFace] = await document.fonts.load(`${weight} ${fontSize} "${family}"`);

          return `${family} ${weight}: ${fontFace?.status ?? 'missing'}`;
        })
      ),
    { fontFaces: FONT_FACES, fontSize: FONT_SIZE }
  );

  expect(statuses).toEqual(
    FONT_FACES.map(({ family, weight }) => `${family} ${weight}: ${LOADED_STATUS}`)
  );

  const siteOrigin = new URL(baseURL ?? '').origin;
  const requestedPaths = requestedUrls.map(url => new URL(url).pathname);
  const outsideUrls = requestedUrls.filter(url => new URL(url).origin !== siteOrigin);

  expect(outsideUrls, 'the requests outside the site').toEqual([]);

  for (const { path } of FONT_FACES) {
    expect(requestedPaths, 'the paths requested by the page').toContain(path);
  }
});

// The page asks for nothing here: the browser downloads the interface family because the text of
// the calculator uses it.
test('shows the page in the interface family, which it loads by itself', async ({ page }) => {
  await openCalculator(page);

  const fontFamily = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  const [firstFamily = ''] = fontFamily.split(FAMILY_SEPARATOR);

  expect(firstFamily.replace(QUOTES_PATTERN, '').trim(), `the font family ${fontFamily}`).toBe(
    INTERFACE_FAMILY
  );
  await expect
    .poll(() =>
      page.evaluate(
        ({ family, quotesPattern }) =>
          [...document.fonts]
            .filter(
              fontFace => fontFace.family.replace(new RegExp(quotesPattern, 'g'), '') === family
            )
            .map(fontFace => fontFace.status),
        { family: INTERFACE_FAMILY, quotesPattern: QUOTES_PATTERN.source }
      )
    )
    .toEqual([LOADED_STATUS]);
});
