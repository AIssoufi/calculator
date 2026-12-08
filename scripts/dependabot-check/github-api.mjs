import {
  API_VERSION,
  DEFAULT_API_URL,
  REQUEST_TIMEOUT_MS,
  TRAILING_SLASHES_PATTERN
} from './constants.mjs';

/**
 * A request that GitHub refused, did not answer, or answered with a text that is not JSON.
 */
export class GitHubApiError extends Error {
  /**
   * @param {{ message: string, status?: number }} params - What went wrong, and the status of the
   * answer, when one came.
   */
  constructor({ message, status }) {
    super(message);
    this.name = 'GitHubApiError';
    this.status = status;
  }
}

/**
 * @typedef {object} RequestParams
 * @property {string} [method] - HTTP method. Defaults to `GET`.
 * @property {string} route - Path of the endpoint from the root of the API, such as
 * `/repos/owner/repo/issues`.
 * @property {Record<string, string | number | boolean>} [query] - Parameters of the query string.
 * @property {unknown} [body] - Body, sent as JSON.
 * @property {number[]} [acceptedStatuses] - Statuses other than 2xx that are an answer rather than
 * an error, such as 404 for a label that may not exist.
 */

/**
 * @typedef {object} GitHubAnswer
 * @property {number} status - Status of the answer.
 * @property {unknown} data - Its body read as JSON, `null` when it is empty.
 */

/**
 * Describes a request in an error message: its method and its route, without the query string.
 *
 * @param {{ method: string, route: string }} params - The method and the route.
 * @returns {string} Such as `GET /repos/owner/repo/issues`.
 */
const describeRequest = ({ method, route }) => `${method} ${route}`;

/**
 * Reads the body of an answer as JSON.
 *
 * @param {{ text: string, description: string }} params - The body, and the request it answers.
 * @returns {unknown} `null` for an empty body.
 * @throws {GitHubApiError} When the body is not JSON.
 */
const parseBody = ({ text, description }) => {
  if (text === '') {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new GitHubApiError({ message: `GitHub gave an unreadable answer to ${description}` });
  }
};

/**
 * Checks that a field of an answer is a list.
 *
 * @param {{ value: unknown, description: string }} params - The field, and the request whose
 * answer holds it.
 * @returns {unknown[]} The list.
 * @throws {GitHubApiError} When the field is not a list.
 */
export const expectList = ({ value, description }) => {
  if (!Array.isArray(value)) {
    throw new GitHubApiError({ message: `GitHub gave an unreadable answer to ${description}` });
  }

  return value;
};

/**
 * Creates a client of the REST API of GitHub, which sends the token with every request. The token
 * goes in a header only, never in the URL or the output.
 *
 * @param {{ apiUrl?: string, token: string }} params - Base URL of the API, with or without a
 * trailing slash, and the token.
 * @returns {{ request: (params: RequestParams) => Promise<GitHubAnswer> }} The client. Its
 * `request` throws a `GitHubApiError` when no answer comes within `REQUEST_TIMEOUT_MS`, on a status
 * other than 2xx that `acceptedStatuses` leaves out, and on a body that is not JSON.
 * @example
 * const client = createGitHubClient({ token: process.env.GITHUB_TOKEN });
 * const route = '/repos/owner/repo/issues';
 * const { data } = await client.request({ route, query: { state: 'all' } });
 */
export const createGitHubClient = ({ apiUrl = DEFAULT_API_URL, token }) => {
  const baseUrl = apiUrl.replace(TRAILING_SLASHES_PATTERN, '');
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': API_VERSION
  };

  /** @param {RequestParams} params */
  const request = async ({ method = 'GET', route, query = {}, body, acceptedStatuses = [] }) => {
    const description = describeRequest({ method, route });
    const url = new URL(`${baseUrl}${route}`);
    const hasBody = body !== undefined;
    let response;

    Object.entries(query).forEach(([name, value]) => url.searchParams.set(name, String(value)));

    try {
      response = await fetch(url, {
        method,
        headers: hasBody ? { ...headers, 'Content-Type': 'application/json' } : headers,
        body: hasBody ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      });
    } catch (error) {
      const reason = error.cause?.code ?? error.message;

      throw new GitHubApiError({ message: `no answer from GitHub to ${description}, ${reason}` });
    }

    const isAnswer = response.ok || acceptedStatuses.includes(response.status);

    if (!isAnswer) {
      throw new GitHubApiError({
        message: `GitHub answered ${response.status} to ${description}`,
        status: response.status
      });
    }

    const data = parseBody({ text: await response.text(), description });

    return { status: response.status, data };
  };

  return { request };
};
