import {
  APP_ROUTE_PATTERNS,
  HTML_CONTENT_TYPE,
  NAVIGATE_FETCH_MODE,
  SECURITY_HEADERS
} from './constants';

/** Parameters of {@link withHeaders}. */
export interface WithHeadersParams {
  /** The response to send. */
  response: Response;
  /** Headers set on it, replacing a header of the same name. */
  headers: Record<string, string>;
}

/**
 * Tells whether a path is a route of the app that has no file, which the Worker answers with the
 * page of the app.
 *
 * @param pathname - The path of the request, such as `/s/abc`.
 * @returns Whether the path is an app route.
 * @example
 * isAppRoute('/s/7f3a9c'); // true
 * isAppRoute('/s/'); // false
 * isAppRoute('/s/7f3a9c/more'); // false
 */
export const isAppRoute = (pathname: string) =>
  APP_ROUTE_PATTERNS.some(pattern => pattern.test(pathname));

/**
 * Tells whether a request opens a page in the browser, rather than fetching data or a file: a
 * browser says so with `Sec-Fetch-Mode: navigate`, and an older client by accepting HTML.
 *
 * @param request - The request received.
 * @returns Whether the request is a navigation.
 * @example
 * isNavigation(new Request('https://calculator.issoufi.fr/s/abc', {
 *   headers: { 'Sec-Fetch-Mode': 'navigate' }
 * })); // true
 */
export const isNavigation = (request: Request) => {
  const fetchMode = request.headers.get('Sec-Fetch-Mode');

  if (fetchMode !== null) {
    return fetchMode === NAVIGATE_FETCH_MODE;
  }

  return (request.headers.get('Accept') ?? '').includes(HTML_CONTENT_TYPE);
};

/**
 * Copies a response with headers set on it. The headers of a fetched response cannot change, so
 * the copy takes its status and body with new headers.
 *
 * @param params - The response, and the headers to set.
 * @returns The response with the headers.
 * @example
 * withHeaders({ response, headers: { 'Cache-Control': 'no-cache' } });
 */
export const withHeaders = ({ response, headers }: WithHeadersParams) => {
  const responseHeaders = new Headers(response.headers);

  for (const [name, value] of Object.entries(headers)) {
    responseHeaders.set(name, value);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders
  });
};

/**
 * Sets the security headers of `public/_headers` on a response that the code of the Worker
 * produces, which Cloudflare sends without the headers of that file.
 *
 * @param response - The response to send.
 * @returns The response with the security headers.
 */
export const withSecurityHeaders = (response: Response) =>
  withHeaders({ response, headers: SECURITY_HEADERS });
