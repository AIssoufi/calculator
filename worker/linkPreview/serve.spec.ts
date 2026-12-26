import indexHtml from '../../index.html?raw';
import { NUMBER_FORMAT } from '../../src/features/calculator/texts';
import { PAGE_CACHE_CONTROL } from '../constants';
import type { Env } from '../types';
import { servePage } from './serve';

const THOUSANDS_SEPARATOR = NUMBER_FORMAT.thousandsSeparator;

const SITE = 'https://calculator.issoufi.fr';

/** The query of the Share mockup, and its calculation as the screen writes it. */
const VAT_SEARCH = '?c=1250x12%25&n=TVA+facture+Dupont';
const VAT_TITLE = `1${THOUSANDS_SEPARATOR}250 × 12 % = 150`;

const HTML_TYPE = 'text/html; charset=utf-8';
const ASSET_CACHE_CONTROL = 'public, max-age=0, must-revalidate';
const INDEX_ETAG = '"index"';
const NOT_FOUND_HTML = '<title>Page introuvable | Calculatrice</title>';

/** The query of each link whose page keeps the card of the site, by what it lacks. */
const LINKS_WITHOUT_PREVIEW = [
  ['a link without c', ''],
  ['a link with a note alone', '?n=TVA'],
  ['a link that does not read', '?c=1250x'],
  ['a link without a result', '?c=1/0'],
  ['a link too long', `?c=1${'+1'.repeat(500)}`]
];

/** What the fake static assets do with each request. */
type ServeAsset = (request: Request) => Response | Promise<Response>;

/** The static assets of the build: index.html at `/`, with its ETag, and 404.html elsewhere. */
const serveBuild: ServeAsset = request => {
  if (new URL(request.url).pathname !== '/') {
    return new Response(NOT_FOUND_HTML, { status: 404, headers: { 'Content-Type': HTML_TYPE } });
  }

  if (request.headers.get('If-None-Match') === INDEX_ETAG) {
    return new Response(null, { status: 304, headers: { ETag: INDEX_ETAG } });
  }

  return new Response(indexHtml, {
    headers: {
      'Content-Type': HTML_TYPE,
      'Content-Length': String(new TextEncoder().encode(indexHtml).length),
      'Cache-Control': ASSET_CACHE_CONTROL,
      ETag: INDEX_ETAG
    }
  });
};

/** Bindings of the Worker whose static assets answer with `serveAsset`, and record each request. */
const createEnv = (serveAsset: ServeAsset = serveBuild) => {
  const fetchAsset = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    serveAsset(new Request(input, init))
  );

  return { env: { ASSETS: { fetch: fetchAsset } } as unknown as Env, fetchAsset };
};

/** The value of the `content` of the `<meta>` tag of a property or a name, as written. */
const readTag = ({ html, name }: { html: string; name: string }) => {
  const tags = html.match(/<meta\b[^>]*>/g) ?? [];
  const tag = tags.find(candidate => candidate.includes(`="${name}"`));

  return tag?.match(/content="([^"]*)"/)?.[1];
};

/** A request for a path of the site. */
const createRequest = ({ pathname, init }: { pathname: string; init?: RequestInit }) =>
  new Request(`${SITE}${pathname}`, init);

describe('servePage', () => {
  it('gives the page of a valid link the title of its calculation, and the image of the site', async () => {
    const { env } = createEnv();

    const response = await servePage({
      request: createRequest({ pathname: `/${VAT_SEARCH}` }),
      env
    });
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(readTag({ html, name: 'og:title' })).toBe(VAT_TITLE);
    expect(readTag({ html, name: 'twitter:title' })).toBe(VAT_TITLE);
    expect(readTag({ html, name: 'og:url' })).toBe(`${SITE}/${VAT_SEARCH.replace('&', '&amp;')}`);
    expect(readTag({ html, name: 'og:image' })).toBe(`${SITE}/og-image.png`);
    expect(readTag({ html, name: 'og:image:alt' })).toBe(
      readTag({ html: indexHtml, name: 'og:image:alt' })
    );
    expect(html).toContain(`<link rel="canonical" href="${SITE}/" />`);
  });

  it('sends that page as HTML, without cache, nor the size and the ETag of the file', async () => {
    const { env } = createEnv();

    const response = await servePage({
      request: createRequest({ pathname: `/${VAT_SEARCH}` }),
      env
    });

    expect(response.headers.get('Content-Type')).toBe(HTML_TYPE);
    expect(response.headers.get('Cache-Control')).toBe(PAGE_CACHE_CONTROL);
    expect(response.headers.get('Content-Length')).toBeNull();
    expect(response.headers.get('ETag')).toBeNull();
  });

  it('asks the static assets for index.html, without the query nor the conditions of the browser', async () => {
    const { env, fetchAsset } = createEnv();

    const response = await servePage({
      request: createRequest({
        pathname: `/${VAT_SEARCH}`,
        init: { headers: { 'If-None-Match': INDEX_ETAG } }
      }),
      env
    });
    const assetRequest = fetchAsset.mock.calls[0][0] as Request;

    expect(response.status).toBe(200);
    expect(assetRequest.url).toBe(`${SITE}/`);
    expect(assetRequest.headers.get('If-None-Match')).toBeNull();
  });

  it('answers a HEAD of a valid link with the headers of that page and no body', async () => {
    const { env, fetchAsset } = createEnv();

    const response = await servePage({
      request: createRequest({ pathname: `/${VAT_SEARCH}`, init: { method: 'HEAD' } }),
      env
    });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
    expect(response.headers.get('ETag')).toBeNull();
    expect((fetchAsset.mock.calls[0][0] as Request).method).toBe('HEAD');
  });

  it.each(LINKS_WITHOUT_PREVIEW)(
    'gives %s the page of the static assets, with the card of the site',
    async (_case, search) => {
      const { env, fetchAsset } = createEnv();
      const request = createRequest({ pathname: `/${search}` });

      const response = await servePage({ request, env });

      expect(response.status).toBe(200);
      expect(await response.text()).toBe(indexHtml);
      expect(response.headers.get('ETag')).toBe(INDEX_ETAG);
      expect(response.headers.get('Cache-Control')).toBe(PAGE_CACHE_CONTROL);
      expect(fetchAsset).toHaveBeenCalledWith(request);
    }
  );

  it('gives a link that does not read the 304 of the static assets when the browser has the page', async () => {
    const { env } = createEnv();

    const response = await servePage({
      request: createRequest({
        pathname: '/?c=1250x',
        init: { headers: { 'If-None-Match': INDEX_ETAG } }
      }),
      env
    });

    expect(response.status).toBe(304);
    expect(response.headers.get('Cache-Control')).toBe(PAGE_CACHE_CONTROL);
  });

  it('gives a request that is not a read the page of the static assets', async () => {
    const { env } = createEnv();

    const response = await servePage({
      request: createRequest({ pathname: `/${VAT_SEARCH}`, init: { method: 'POST' } }),
      env
    });

    expect(await response.text()).toBe(indexHtml);
  });

  it('passes on an error of the static assets for a valid link, without tags', async () => {
    const { env } = createEnv(() => new Response(NOT_FOUND_HTML, { status: 404 }));

    const response = await servePage({
      request: createRequest({ pathname: `/${VAT_SEARCH}` }),
      env
    });

    expect(response.status).toBe(404);
    expect(await response.text()).toBe(NOT_FOUND_HTML);
    expect(response.headers.get('Cache-Control')).toBe(PAGE_CACHE_CONTROL);
  });
});
