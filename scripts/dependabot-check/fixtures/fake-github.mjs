// A fake REST API of GitHub for the tests of the check: it serves the workflows, the runs, the
// issues, their comments and the labels of one repository, and keeps the issues, comments and
// labels that the check writes, so that several checks in a row see what the previous ones did.
import { once } from 'node:events';
import { createServer } from 'node:http';

/** Repository of the fake API. */
export const REPOSITORY = 'owner/repo';

/** The workflow of Dependabot Updates, as the API lists it. */
export const DEPENDABOT_WORKFLOW = Object.freeze({
  id: 391679699,
  name: 'Dependabot Updates',
  path: 'dynamic/dependabot/dependabot-updates'
});

/** When the fake API writes the comments it receives: after every run of the tests. */
export const WRITE_TIME = '2026-12-31T06:41:00Z';

const REPOSITORY_ROUTE = `/repos/${REPOSITORY}`;

/** Routes of the fake API, from the path after the repository. */
const ROUTES = Object.freeze({
  workflows: /^\/actions\/workflows$/,
  workflowRuns: /^\/actions\/workflows\/(\d+)\/runs$/,
  run: /^\/actions\/runs\/(\d+)$/,
  issues: /^\/issues$/,
  issue: /^\/issues\/(\d+)$/,
  issueComments: /^\/issues\/(\d+)\/comments$/,
  issueLabels: /^\/issues\/(\d+)\/labels$/,
  labels: /^\/labels$/,
  label: /^\/labels\/([^/]+)$/
});

/**
 * Reads the body of a request as JSON.
 *
 * @param {import('node:http').IncomingMessage} request - The request.
 * @returns {Promise<unknown>} `undefined` for an empty body.
 */
const readBody = async request => {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  const text = Buffer.concat(chunks).toString('utf8');

  return text === '' ? undefined : JSON.parse(text);
};

/**
 * Starts a fake API of GitHub on a free local port.
 *
 * @param {{ workflows?: object[], runs?: object[], issues?: object[], labels?: string[],
 * dropsLabelsOfNewIssues?: boolean, failures?: Record<string, number | string> }} [params] - The
 * workflows; the runs of Dependabot Updates; the issues, each with `comments` (a list of texts)
 * and `labels` (a list of names); the labels of the repository; whether a new issue loses its
 * labels, as when its author may not set them; and, by `<METHOD> <path after the repository>`,
 * a status to answer with, or a body that is not JSON (a text) with the status 200.
 * @returns {Promise<{ apiUrl: string, requests: { method: string, path: string, query:
 * URLSearchParams, headers: object, body: unknown }[], state: { runs: object[], issues: object[],
 * labels: string[] }, close: () => void }>} The base URL, the requests received, and the state,
 * which a test may change between two checks.
 */
export const startFakeGitHub = async ({
  workflows = [DEPENDABOT_WORKFLOW],
  runs = [],
  issues = [],
  labels = [],
  dropsLabelsOfNewIssues = false,
  failures = {}
} = {}) => {
  const state = {
    runs: structuredClone(runs),
    issues: issues.map(issue => ({
      state: 'open',
      body: '',
      comments: [],
      labels: [],
      ...structuredClone(issue)
    })),
    labels: [...labels]
  };
  const requests = [];

  // The API gives the number of comments of an issue, and its labels as objects.
  const toApiIssue = issue => ({
    ...issue,
    comments: issue.comments.length,
    labels: issue.labels.map(name => ({ name }))
  });

  const findIssue = number => state.issues.find(issue => issue.number === Number(number));

  /** Answers a request from the state, or gives `undefined` for a route the fake lacks. */
  const answer = ({ method, path, query, body }) => {
    const match = name => ROUTES[name].exec(path);

    if (method === 'GET' && match('workflows')) {
      return [200, { total_count: workflows.length, workflows }];
    }

    if (method === 'GET' && match('workflowRuns')) {
      return [200, { total_count: state.runs.length, workflow_runs: state.runs }];
    }

    if (method === 'GET' && match('run')) {
      const run = state.runs.find(candidate => candidate.id === Number(match('run')[1]));

      return run ? [200, run] : [404, { message: 'Not Found' }];
    }

    if (method === 'GET' && match('issues')) {
      const label = query.get('labels');
      const listed = state.issues
        .filter(issue => !label || issue.labels.includes(label))
        .toSorted((first, second) => second.number - first.number)
        .map(toApiIssue);

      return [200, listed];
    }

    if (method === 'POST' && match('issues')) {
      const issue = {
        number: Math.max(0, ...state.issues.map(({ number }) => number)) + 1,
        title: body.title,
        body: body.body,
        state: 'open',
        comments: [],
        labels: dropsLabelsOfNewIssues ? [] : (body.labels ?? [])
      };

      state.issues.push(issue);

      return [201, toApiIssue(issue)];
    }

    if (method === 'PATCH' && match('issue')) {
      const issue = findIssue(match('issue')[1]);

      Object.assign(issue, body);

      return [200, toApiIssue(issue)];
    }

    if (method === 'GET' && match('issueComments')) {
      const since = query.get('since') ?? '';
      const comments = findIssue(match('issueComments')[1])
        .comments.map(comment => (typeof comment === 'string' ? { body: comment } : comment))
        .map(comment => ({ updated_at: WRITE_TIME, ...comment }))
        .filter(comment => comment.updated_at >= since);

      return [200, comments];
    }

    if (method === 'POST' && match('issueComments')) {
      findIssue(match('issueComments')[1]).comments.push(body.body);

      return [201, { body: body.body }];
    }

    if (method === 'POST' && match('issueLabels')) {
      const issue = findIssue(match('issueLabels')[1]);

      issue.labels.push(...body.labels);

      return [200, issue.labels.map(name => ({ name }))];
    }

    if (method === 'GET' && match('label')) {
      const name = decodeURIComponent(match('label')[1]);

      return state.labels.includes(name) ? [200, { name }] : [404, { message: 'Not Found' }];
    }

    if (method === 'POST' && match('labels')) {
      state.labels.push(body.name);

      return [201, body];
    }

    return undefined;
  };

  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const isInRepository = url.pathname.startsWith(REPOSITORY_ROUTE);
    const path = isInRepository ? url.pathname.slice(REPOSITORY_ROUTE.length) : url.pathname;
    const body = await readBody(request);
    const method = request.method;

    requests.push({ method, path, query: url.searchParams, headers: request.headers, body });

    const failure = failures[`${method} ${path}`];

    if (typeof failure === 'string') {
      response.writeHead(200);
      response.end(failure);

      return;
    }

    const [status, data] = failure
      ? [failure, { message: 'Failure' }]
      : (answer({ method, path, query: url.searchParams, body }) ?? [
          404,
          { message: 'Not Found' }
        ]);

    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(data));
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  const close = () => {
    server.closeAllConnections();
    server.close();
  };

  return { apiUrl: `http://127.0.0.1:${server.address().port}`, requests, state, close };
};

/**
 * Gives a local URL where nothing listens, by closing a server right after it starts.
 *
 * @returns {Promise<string>} The URL.
 */
export const findClosedUrl = async () => {
  const server = createServer();

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();

  server.close();
  await once(server, 'close');

  return `http://127.0.0.1:${port}`;
};
