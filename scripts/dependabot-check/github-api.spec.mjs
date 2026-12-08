import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { after, describe, it } from 'node:test';
import { createGitHubClient, expectList, GitHubApiError } from './github-api.mjs';
import { findClosedUrl } from './fixtures/fake-github.mjs';

const TOKEN = 'a-token';
const servers = [];

after(() => {
  servers.forEach(server => {
    server.closeAllConnections();
    server.close();
  });
});

/**
 * Serves one answer on a free local port, and keeps the requests with their body.
 *
 * @param {{ status?: number, body?: string }} [answer] - The answer to every request.
 */
const serve = async ({ status = 200, body = '{}' } = {}) => {
  const requests = [];
  const server = createServer(async (request, response) => {
    const chunks = [];

    for await (const chunk of request) {
      chunks.push(chunk);
    }

    requests.push({ request, body: Buffer.concat(chunks).toString('utf8') });
    response.writeHead(status);
    response.end(body);
  });

  servers.push(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  return { apiUrl: `http://127.0.0.1:${server.address().port}`, requests };
};

describe('createGitHubClient', () => {
  it('gives the status and the body read as JSON', async () => {
    const { apiUrl } = await serve({ status: 201, body: '{ "number": 1 }' });
    const client = createGitHubClient({ apiUrl, token: TOKEN });

    assert.deepEqual(await client.request({ route: '/issues' }), {
      status: 201,
      data: { number: 1 }
    });
  });

  it('gives null for an empty body', async () => {
    const { apiUrl } = await serve({ status: 204, body: '' });
    const client = createGitHubClient({ apiUrl, token: TOKEN });

    assert.deepEqual(await client.request({ route: '/issues' }), { status: 204, data: null });
  });

  it('writes the query string, and sends GET without a body by default', async () => {
    const { apiUrl, requests } = await serve();
    const client = createGitHubClient({ apiUrl, token: TOKEN });

    await client.request({
      route: '/repos/o/r/issues',
      query: { labels: 'a b', per_page: 100, all: true }
    });

    const [{ request, body }] = requests;

    assert.equal(request.method, 'GET');
    assert.equal(request.url, '/repos/o/r/issues?labels=a+b&per_page=100&all=true');
    assert.equal(request.headers['content-type'], undefined);
    assert.equal(body, '');
  });

  it('sends a body as JSON', async () => {
    const { apiUrl, requests } = await serve();
    const client = createGitHubClient({ apiUrl, token: TOKEN });

    await client.request({ method: 'PATCH', route: '/issues/1', body: { state: 'closed' } });

    const [{ request, body }] = requests;

    assert.equal(request.method, 'PATCH');
    assert.equal(request.headers['content-type'], 'application/json');
    assert.equal(body, '{"state":"closed"}');
  });

  it('sends the token, the media type and the version of the API', async () => {
    const { apiUrl, requests } = await serve();

    await createGitHubClient({ apiUrl, token: TOKEN }).request({ route: '/issues' });

    const { headers } = requests[0].request;

    assert.equal(headers.authorization, `Bearer ${TOKEN}`);
    assert.equal(headers.accept, 'application/vnd.github+json');
    assert.equal(headers['x-github-api-version'], '2022-11-28');
  });

  it('drops the trailing slashes of the URL of the API', async () => {
    const { apiUrl, requests } = await serve();

    await createGitHubClient({ apiUrl: `${apiUrl}//`, token: TOKEN }).request({ route: '/issues' });

    assert.equal(requests[0].request.url, '/issues');
  });

  it('gives an accepted status other than 2xx as an answer', async () => {
    const { apiUrl } = await serve({ status: 404, body: '{ "message": "Not Found" }' });
    const client = createGitHubClient({ apiUrl, token: TOKEN });
    const answer = await client.request({ route: '/labels/x', acceptedStatuses: [404] });

    assert.deepEqual(answer, { status: 404, data: { message: 'Not Found' } });
  });

  for (const status of [301, 401, 404, 422, 500]) {
    it(`throws on a status ${status} that is not accepted`, async () => {
      const { apiUrl } = await serve({ status });
      const client = createGitHubClient({ apiUrl, token: TOKEN });

      await assert.rejects(client.request({ method: 'POST', route: '/issues', body: {} }), {
        name: 'GitHubApiError',
        message: `GitHub answered ${status} to POST /issues`,
        status
      });
    });
  }

  for (const body of ['<html>', '{', 'undefined']) {
    it(`throws on a body that is not JSON, ${JSON.stringify(body)}`, async () => {
      const { apiUrl } = await serve({ body });
      const client = createGitHubClient({ apiUrl, token: TOKEN });

      await assert.rejects(client.request({ route: '/issues' }), {
        name: 'GitHubApiError',
        message: 'GitHub gave an unreadable answer to GET /issues'
      });
    });
  }

  it('throws when GitHub does not answer', async () => {
    const client = createGitHubClient({ apiUrl: await findClosedUrl(), token: TOKEN });

    await assert.rejects(client.request({ route: '/issues' }), {
      name: 'GitHubApiError',
      message: 'no answer from GitHub to GET /issues, ECONNREFUSED'
    });
  });
});

describe('expectList', () => {
  it('gives a list back', () => {
    const list = [1, 2];

    assert.equal(expectList({ value: list, description: 'GET /issues' }), list);
    assert.deepEqual(expectList({ value: [], description: 'GET /issues' }), []);
  });

  for (const [label, value] of [
    ['an object', { items: [] }],
    ['null', null],
    ['undefined', undefined],
    ['a text', '[]']
  ]) {
    it(`throws on ${label}`, () => {
      assert.throws(() => expectList({ value, description: 'GET /issues' }), {
        name: 'GitHubApiError',
        message: 'GitHub gave an unreadable answer to GET /issues'
      });
    });
  }

  it('throws an error of the API', () => {
    assert.throws(() => expectList({ value: null, description: 'GET /x' }), GitHubApiError);
  });
});
