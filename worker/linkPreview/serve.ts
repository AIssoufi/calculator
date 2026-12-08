import { INDEX_PATH, PAGE_CACHE_CONTROL } from '../constants';
import type { Env } from '../types';
import { withHeaders } from '../utils';
import { getLinkPreview, writePreviewTags } from './page';

/** Parameters of {@link servePage}. */
export interface ServePageParams {
  /** The request received. */
  request: Request;
  /** The bindings of the Worker. */
  env: Env;
}

/** The methods that read a page, the only ones a link preview sends. */
const READ_METHODS = new Set(['GET', 'HEAD']);

/** Headers of a static file that do not describe a page whose tags the Worker wrote. */
const STATIC_FILE_HEADERS = ['Content-Length', 'ETag'];

/**
 * Reads the preview of the shared link of a request that reads it.
 *
 * @returns The preview; `null` for another method, or an address without a calculation that reads.
 */
const getRequestPreview = (request: Request) =>
  READ_METHODS.has(request.method) ? getLinkPreview(new URL(request.url)) : null;

/**
 * Answers `/`, the page of the app. For a shared link whose calculation reads, it writes the tags
 * of its preview into the page, so that a link preview, which runs no JavaScript, titles the link
 * with its calculation; it asks the static assets without the conditions of the
 * request, since the copy of a browser does not hold these tags. Any other request gets the page
 * as the static assets serve it, a 304 included. Both are revalidated on every visit, as
 * `public/_headers` asks for `/`.
 *
 * @returns The page.
 */
export const servePage = async ({ request, env }: ServePageParams): Promise<Response> => {
  const preview = getRequestPreview(request);

  if (!preview) {
    const page = await env.ASSETS.fetch(request);

    return withHeaders({ response: page, headers: { 'Cache-Control': PAGE_CACHE_CONTROL } });
  }

  const page = await env.ASSETS.fetch(
    new Request(new URL(INDEX_PATH, request.url), { method: request.method })
  );

  if (!page.ok) {
    return withHeaders({ response: page, headers: { 'Cache-Control': PAGE_CACHE_CONTROL } });
  }

  const headers = new Headers(page.headers);

  STATIC_FILE_HEADERS.forEach(name => headers.delete(name));
  headers.set('Cache-Control', PAGE_CACHE_CONTROL);

  const html =
    request.method === 'GET' ? writePreviewTags({ html: await page.text(), preview }) : null;

  return new Response(html, { status: page.status, headers });
};
