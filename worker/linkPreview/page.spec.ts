import indexHtml from '../../index.html?raw';
import { NUMBER_FORMAT } from '../../src/features/calculator/texts';
import { escapeAttribute, getLinkPreview, writePreviewTags, type LinkPreview } from './page';

const THOUSANDS_SEPARATOR = NUMBER_FORMAT.thousandsSeparator;

const SITE = 'https://calculator.issoufi.fr';

/** The query of the Share mockup. */
const VAT_SEARCH = '?c=1250x12%25&n=TVA+facture+Dupont';

/** The calculation of the Share mockup, as the screen writes it. */
const VAT_TITLE = `1${THOUSANDS_SEPARATOR}250 × 12 % = 150`;

/** The page of the app, as Vite builds it from this file. */
const INDEX_HTML = indexHtml;

/** The preview of the link of the Share mockup. */
const VAT_PREVIEW: LinkPreview = { title: VAT_TITLE, pageUrl: `${SITE}/${VAT_SEARCH}` };

/** The address of the link of the Share mockup, as an attribute of HTML writes it. */
const ESCAPED_VAT_URL = `${SITE}/${VAT_SEARCH.replace('&', '&amp;')}`;

/** The value of the `content` of the `<meta>` tag of a property or a name, as written. */
const readTag = ({ html, name }: { html: string; name: string }) => {
  const tags = html.match(/<meta\b[^>]*>/g) ?? [];
  const tag = tags.find(candidate => new RegExp(`(property|name)="${name}"`).test(candidate));

  return tag?.match(/content="([^"]*)"/)?.[1];
};

/** How many `<meta>` tags a page holds. */
const countTags = (html: string) => (html.match(/<meta\b/g) ?? []).length;

describe('getLinkPreview', () => {
  it('gives the calculation as the title and the link as the address, its note left out of the title', () => {
    expect(getLinkPreview(new URL(`${SITE}/${VAT_SEARCH}`))).toEqual({
      title: VAT_TITLE,
      pageUrl: `${SITE}/${VAT_SEARCH}`
    });
  });

  it('writes the query again as the app writes it, without the other parameters', () => {
    const preview = getLinkPreview(new URL(`${SITE}/?utm_source=x&n=+TVA++facture+&c=1250x12%25`));

    expect(preview?.pageUrl).toBe(`${SITE}/?c=1250x12%25&n=TVA+facture`);
  });

  it('gives a calculation without a note its title and its address', () => {
    expect(getLinkPreview(new URL(`${SITE}/?c=2x3`))).toEqual({
      title: '2 × 3 = 6',
      pageUrl: `${SITE}/?c=2x3`
    });
  });

  it('names the address of the request, a port included, as a preview does', () => {
    expect(getLinkPreview(new URL('http://localhost:4187/?c=2x3'))?.pageUrl).toBe(
      'http://localhost:4187/?c=2x3'
    );
  });

  it.each([
    ['no query', ''],
    ['no c', '?n=TVA'],
    ['an empty c', '?c='],
    ['a calculation that does not read', '?c=1250x'],
    ['a calculation without an operator', '?c=1250'],
    ['a calculation without a result', '?c=1/0'],
    ['a calculation too long', `?c=1${'+1'.repeat(500)}`]
  ])('gives null for %s, whose page keeps the card of the site', (_case, search) => {
    expect(getLinkPreview(new URL(`${SITE}/${search}`))).toBeNull();
  });
});

describe('escapeAttribute', () => {
  it('escapes the characters that end or open an attribute or a tag', () => {
    expect(escapeAttribute('a "b" & <c>')).toBe('a &quot;b&quot; &amp; &lt;c&gt;');
  });

  it('keeps any other character, an apostrophe and the signs of the calculator included', () => {
    expect(escapeAttribute(`${VAT_TITLE} · l’été 'x'`)).toBe(`${VAT_TITLE} · l’été 'x'`);
  });
});

describe('writePreviewTags', () => {
  it('gives the page of the app the title and the address of the link', () => {
    const html = writePreviewTags({ html: INDEX_HTML, preview: VAT_PREVIEW });

    expect(readTag({ html, name: 'og:title' })).toBe(VAT_TITLE);
    expect(readTag({ html, name: 'og:url' })).toBe(ESCAPED_VAT_URL);
    expect(readTag({ html, name: 'twitter:title' })).toBe(VAT_TITLE);
  });

  it('keeps every other tag: the image of the site, the canonical link, the description and the title', () => {
    const html = writePreviewTags({ html: INDEX_HTML, preview: VAT_PREVIEW });

    for (const name of ['og:image', 'og:image:alt', 'og:image:width', 'og:description']) {
      expect(readTag({ html, name }), name).toBe(readTag({ html: INDEX_HTML, name }));
    }

    expect(readTag({ html, name: 'og:image' })).toBe(`${SITE}/og-image.png`);
    expect(readTag({ html, name: 'twitter:card' })).toBe('summary_large_image');
    expect(html).toContain('<link rel="canonical" href="https://calculator.issoufi.fr/" />');
    expect(html).toContain('<title>Calculatrice</title>');
    expect(countTags(html)).toBe(countTags(INDEX_HTML) + 1);
  });

  it('adds the missing tags at the end of the head, indented as its children', () => {
    const html = writePreviewTags({
      html: '<html>\n  <head>\n    <title>x</title>\n  </head>\n</html>',
      preview: VAT_PREVIEW
    });

    expect(html).toBe(
      '<html>\n  <head>\n    <title>x</title>\n' +
        `    <meta property="og:url" content="${ESCAPED_VAT_URL}" />\n` +
        `    <meta property="og:title" content="${VAT_TITLE}" />\n` +
        `    <meta name="twitter:title" content="${VAT_TITLE}" />\n` +
        '  </head>\n</html>'
    );
  });

  it('adds the missing tags right before the end of a head that shares its line', () => {
    const html = writePreviewTags({ html: '<head><title>x</title></head>', preview: VAT_PREVIEW });

    expect(html.startsWith('<head><title>x</title><meta property="og:url"')).toBe(true);
    expect(html.endsWith(`<meta name="twitter:title" content="${VAT_TITLE}" />\n</head>`)).toBe(
      true
    );
  });

  it('sets the tags that the page has, whatever the order of their attributes, without adding any', () => {
    const page =
      '<head><meta content="old" name="twitter:title"><meta property="og:url" content="old">' +
      '<meta property="og:title" content="old"></head>';
    const html = writePreviewTags({ html: page, preview: VAT_PREVIEW });

    expect(readTag({ html, name: 'twitter:title' })).toBe(VAT_TITLE);
    expect(readTag({ html, name: 'og:url' })).toBe(ESCAPED_VAT_URL);
    expect(countTags(html)).toBe(3);
  });

  it('escapes the values', () => {
    const html = writePreviewTags({
      html: INDEX_HTML,
      preview: { ...VAT_PREVIEW, title: 'a "b" <c> & d' }
    });

    expect(readTag({ html, name: 'og:title' })).toBe('a &quot;b&quot; &lt;c&gt; &amp; d');
    expect(readTag({ html, name: 'twitter:title' })).toBe('a &quot;b&quot; &lt;c&gt; &amp; d');
  });

  it.each([
    ['a page without a head', '<p>Calculatrice</p>'],
    ['an empty page', '']
  ])('leaves %s as it is', (_case, page) => {
    expect(writePreviewTags({ html: page, preview: VAT_PREVIEW })).toBe(page);
  });
});
