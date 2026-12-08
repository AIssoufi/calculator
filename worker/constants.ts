/**
 * The security headers that `public/_headers` sets on every path (`/*`). Cloudflare applies that
 * file to the static files only, never to a response of the code of the Worker, so the Worker sets
 * these on each response it produces. `e2e/headers.spec.ts` checks that both say the same.
 */
export const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; require-trusted-types-for 'script'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin'
} as const;

/**
 * The mode of Vite under its dev server, `pnpm start`, which replaces `import.meta.env.MODE` with
 * it in the code of the Worker: `vite build` runs in `production`, and Vitest in `test`.
 * Reference: https://vite.dev/guide/env-and-mode#modes
 */
export const DEV_SERVER_MODE = 'development';

/**
 * The security header that the Worker leaves out under the dev server (#243). There, Vite writes
 * the preamble of React Refresh into the page as an inline script, which this policy blocks, so
 * that React never starts and the page stays blank. A build writes no inline script into the
 * page: `vite build`, `vite preview` and the site send the whole policy.
 */
export const DEV_SERVER_OMITTED_HEADER = 'Content-Security-Policy';

/**
 * The cache header of the page of the app, as `public/_headers` sets it on `/`: revalidated on
 * every visit, so that a deployment shows at once. The Worker sends it with the page it serves at
 * an app route.
 */
export const PAGE_CACHE_CONTROL = 'no-cache';

/**
 * The cache header of the page of a service unavailable: a browser keeps no copy of it, so that
 * « Réessayer » asks the Worker again.
 */
export const SERVICE_UNAVAILABLE_CACHE_CONTROL = 'no-store';

/**
 * The cache header of the answers of the accounts: each one belongs to one user, at one moment, so
 * no cache keeps a copy.
 */
export const NO_STORE_CACHE_CONTROL = 'no-store';

/**
 * The routes of the app that have no file, which the Worker answers with the page of the app and
 * a 200 status: `/s/<id>`, the invitation to a shared session (decision 0016), and `/compte`,
 * « Mon compte » (journal J12). `run_worker_first` of `wrangler.jsonc` sends their paths to the
 * Worker.
 */
export const APP_ROUTE_PATTERNS = [/^\/s\/[^/]+$/, /^\/compte$/];

/**
 * Where the static assets serve the page of the app: they redirect `/index.html` to `/`.
 */
export const INDEX_PATH = '/';

/**
 * Where the static assets serve `503.html`, the page of a service unavailable: they redirect
 * `/503.html` to `/503`.
 */
export const SERVICE_UNAVAILABLE_PAGE_PATH = '/503';

/** The status of a request that the Worker refuses, such as a session opened by another site. */
export const FORBIDDEN_STATUS = 403;

/** The status of a service unavailable. */
export const SERVICE_UNAVAILABLE_STATUS = 503;

/** The lowest status of a failure of the server, such as a 500 of Better Auth. */
export const INTERNAL_ERROR_STATUS = 500;

/**
 * The answer to a navigation when even the page of a service unavailable cannot be read: its
 * title, as plain text.
 */
export const SERVICE_UNAVAILABLE_TEXT = 'Service indisponible';

/** The type of {@link SERVICE_UNAVAILABLE_TEXT}. */
export const PLAIN_TEXT_CONTENT_TYPE = 'text/plain; charset=utf-8';

/** The type of the page of a service unavailable, `503.html`. */
export const HTML_PAGE_CONTENT_TYPE = 'text/html; charset=utf-8';

/** The value of `Sec-Fetch-Mode` that a browser sends when it opens a page. */
export const NAVIGATE_FETCH_MODE = 'navigate';

/**
 * The type of a page, in the `Accept` header of a request: a client that sends no `Sec-Fetch-Mode`
 * opens a page when it accepts this type.
 */
export const HTML_CONTENT_TYPE = 'text/html';
