import {
  HTML_PAGE_CONTENT_TYPE,
  INDEX_PATH,
  INTERNAL_ERROR_STATUS,
  PAGE_CACHE_CONTROL,
  NO_STORE_CACHE_CONTROL,
  PLAIN_TEXT_CONTENT_TYPE,
  SERVICE_UNAVAILABLE_CACHE_CONTROL,
  SERVICE_UNAVAILABLE_PAGE_PATH,
  SERVICE_UNAVAILABLE_STATUS,
  SERVICE_UNAVAILABLE_TEXT
} from './constants';
import { isAuthPath, serveAuth } from './auth';
import { isHistoryPath, serveHistory } from './history/serve';
import { servePage } from './linkPreview/serve';
import { connectToSession, getSessionId } from './session/connect';
import { isSessionsStatusPath, serveSessionsStatus } from './session/status';
import type { Env } from './types';
import { isAppRoute, isNavigation, withHeaders, withSecurityHeaders } from './utils';

export { CalculatorSession } from './session/CalculatorSession';

/** Parameters of {@link serveRequest} and {@link serveServiceUnavailable}. */
interface ServeParams {
  /** The request received. */
  request: Request;
  /** The bindings of the Worker. */
  env: Env;
}

/** Parameters of {@link fetchAsset}. */
interface FetchAssetParams extends ServeParams {
  /** The path of the file in the site, such as `/`. */
  pathname: string;
}

/**
 * Reads a file of the static assets at a path of the site, with the method and the headers of
 * the request, so that a conditional request still gets its 304.
 */
const fetchAsset = ({ request, env, pathname }: FetchAssetParams) =>
  env.ASSETS.fetch(new Request(new URL(pathname, request.url), request));

/**
 * Answers a request that failed: a navigation with the page of a service unavailable, at the
 * address asked, so that « Réessayer » opens it again; any other request with the status alone.
 * When even that page cannot be read, the navigation gets its title as plain text.
 */
const serveServiceUnavailable = async ({ request, env }: ServeParams) => {
  if (!isNavigation(request)) {
    return new Response(null, { status: SERVICE_UNAVAILABLE_STATUS });
  }

  try {
    const page = await fetchAsset({
      request: new Request(request.url),
      env,
      pathname: SERVICE_UNAVAILABLE_PAGE_PATH
    });

    if (!page.ok) {
      throw new Error(`${SERVICE_UNAVAILABLE_PAGE_PATH} answered ${page.status}`);
    }

    return new Response(page.body, {
      status: SERVICE_UNAVAILABLE_STATUS,
      headers: {
        'Content-Type': HTML_PAGE_CONTENT_TYPE,
        'Cache-Control': SERVICE_UNAVAILABLE_CACHE_CONTROL
      }
    });
  } catch (error) {
    console.error('The page of a service unavailable could not be read.', error);

    return new Response(SERVICE_UNAVAILABLE_TEXT, {
      status: SERVICE_UNAVAILABLE_STATUS,
      headers: {
        'Content-Type': PLAIN_TEXT_CONTENT_TYPE,
        'Cache-Control': SERVICE_UNAVAILABLE_CACHE_CONTROL
      }
    });
  }
};

/** Parameters of {@link serveApi}. */
interface ServeApiParams extends ServeParams {
  /** Answers the request, or gives `null` when the accounts are off. */
  serve: (params: ServeParams) => Promise<Response | null>;
}

/**
 * Answers a request of the API of the accounts, never kept by a cache: under `/api/auth` with
 * Better Auth (decision 0017), at `/api/history` and `/api/history/export` with the history of the
 * account (decision 0018). Accounts that are off, without the database or the secrets of the
 * Worker, and a failure of Better Auth or of the database, answer as a service unavailable.
 */
const serveApi = async ({ request, env, serve }: ServeApiParams) => {
  const response = await serve({ request, env });

  if (response === null) {
    return serveServiceUnavailable({ request, env });
  }

  const hasFailed = response.status >= INTERNAL_ERROR_STATUS;

  if (hasFailed) {
    console.error(
      `${request.method} ${new URL(request.url).pathname} failed with ${response.status}.`
    );

    return serveServiceUnavailable({ request, env });
  }

  return withHeaders({ response, headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL } });
};

/**
 * Answers a request that `run_worker_first` sends to the Worker, but the WebSocket of a session:
 * the accounts (`/api/auth/*`) with Better Auth, the history of the account (`/api/history`,
 * `/api/history/export`), the page of the app at `/`, with the preview of a shared link it
 * carries, an app route with the page of the app and a 200 status, any other path as the static
 * assets do, with the 404 page for a path that matches no file.
 */
const serveRequest = async ({ request, env }: ServeParams) => {
  const { pathname } = new URL(request.url);

  if (isAuthPath(pathname)) {
    return serveApi({ request, env, serve: serveAuth });
  }

  if (isHistoryPath(pathname)) {
    return serveApi({ request, env, serve: serveHistory });
  }

  if (pathname === INDEX_PATH) {
    return servePage({ request, env });
  }

  if (!isAppRoute(pathname)) {
    return env.ASSETS.fetch(request);
  }

  const page = await fetchAsset({ request, env, pathname: INDEX_PATH });

  return withHeaders({ response: page, headers: { 'Cache-Control': PAGE_CACHE_CONTROL } });
};

/**
 * The Worker of the app (decision 0015). The static assets answer every path that matches a file
 * of the build, with the headers of `public/_headers`, and every path that matches none with the
 * 404 page; the code below answers only the paths of `run_worker_first` in `wrangler.jsonc`. It
 * hands the WebSocket of a shared session, `/session/<id>`, to the Durable Object of that session
 * (decision 0016), whose answer goes as it is, answers the uptime monitor of the sessions at
 * `/session/<zeros>/status`, and sets the security headers of `_headers` on each of its other
 * responses, which Cloudflare sends without them. It turns a failure into a 503.
 */
export default {
  async fetch(request, env) {
    try {
      const { pathname } = new URL(request.url);

      if (isSessionsStatusPath(pathname)) {
        return await serveSessionsStatus({ request, env });
      }

      const sessionId = getSessionId(pathname);

      if (sessionId !== null) {
        return await connectToSession({ request, env, sessionId });
      }

      return withSecurityHeaders(await serveRequest({ request, env }));
    } catch (error) {
      console.error(`${request.method} ${new URL(request.url).pathname} failed.`, error);

      return withSecurityHeaders(await serveServiceUnavailable({ request, env }));
    }
  }
} satisfies ExportedHandler<Env>;
