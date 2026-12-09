import { describe, expect, it, vi } from 'vitest';

import { createTestEntry, TEST_NOW } from '../testUtils';
import { type Fetch, requestHistoryChanges, sendHistoryChanges } from './api';

/** Parameters of {@link answer}. */
interface AnswerParams {
  /** The JSON of the answer, or a text that is no JSON. */
  body?: unknown;
  /** The status. @default 200 */
  status?: number;
}

/** A `fetch` that answers once, and keeps what it was asked. */
const answer = ({ body = {}, status = 200 }: AnswerParams = {}) =>
  vi.fn<Fetch>(async () => {
    const text = typeof body === 'string' ? body : JSON.stringify(body);

    return new Response(text, { status, headers: { 'Content-Type': 'application/json' } });
  });

/** A `fetch` that fails like the network of a browser offline. */
const offline = () =>
  vi.fn<Fetch>(async () => {
    throw new TypeError('Failed to fetch');
  });

describe('requestHistoryChanges', () => {
  it('asks for the changes since the stamp, as JSON, without the cache', async () => {
    const fetch = answer({ body: { entries: [], cursor: 0, isFullHistory: true } });

    await requestHistoryChanges({ since: 0, fetch });

    expect(fetch).toHaveBeenCalledWith('/api/history?since=0', {
      headers: { Accept: 'application/json' },
      cache: 'no-store'
    });
  });

  it('gives the changes read from the answer', async () => {
    const entry = createTestEntry();
    const fetch = answer({ body: { entries: [entry], cursor: TEST_NOW, isFullHistory: false } });

    expect(await requestHistoryChanges({ since: 12, fetch })).toEqual({
      isOk: true,
      changes: { entries: [entry], cursor: TEST_NOW, isFullHistory: false }
    });
    expect(fetch.mock.calls[0][0]).toBe('/api/history?since=12');
  });

  it('says the browser is offline when the network fails', async () => {
    expect(await requestHistoryChanges({ since: 0, fetch: offline() })).toEqual({
      isOk: false,
      failure: 'offline'
    });
  });

  it('says the session ended for a 401', async () => {
    expect(await requestHistoryChanges({ since: 0, fetch: answer({ status: 401 }) })).toEqual({
      isOk: false,
      failure: 'signedOut'
    });
  });

  it.each([
    ['a 400', { status: 400 }],
    ['a 404', { status: 404 }],
    ['a 500', { status: 500 }],
    ['a 503 while the accounts are off', { status: 503 }],
    ['a text that is no JSON', { body: '<!doctype html>' }],
    ['JSON of another shape', { body: { entries: 'none' } }]
  ])('says the request failed for %s', async (_name, params) => {
    expect(await requestHistoryChanges({ since: 0, fetch: answer(params) })).toEqual({
      isOk: false,
      failure: 'failed'
    });
  });
});

describe('sendHistoryChanges', () => {
  it('posts the changes as JSON', async () => {
    const entry = createTestEntry({ note: 'TVA' });
    const fetch = answer({ body: { written: 1 } });

    await sendHistoryChanges({ changes: [entry], fetch });

    expect(fetch).toHaveBeenCalledWith('/api/history', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes: [entry] })
    });
  });

  it('gives how many changes the Worker kept, none included', async () => {
    expect(
      await sendHistoryChanges({ changes: [], fetch: answer({ body: { written: 0 } }) })
    ).toEqual({ isOk: true, written: 0 });
    expect(
      await sendHistoryChanges({
        changes: [createTestEntry(), createTestEntry()],
        fetch: answer({ body: { written: 2 } })
      })
    ).toEqual({ isOk: true, written: 2 });
  });

  it('says the browser is offline, or the session ended', async () => {
    const changes = [createTestEntry()];

    expect(await sendHistoryChanges({ changes, fetch: offline() })).toEqual({
      isOk: false,
      failure: 'offline'
    });
    expect(await sendHistoryChanges({ changes, fetch: answer({ status: 401 }) })).toEqual({
      isOk: false,
      failure: 'signedOut'
    });
  });

  it.each([
    ['a 413 for too many changes', { status: 413 }],
    ['a 415', { status: 415 }],
    ['a 500', { status: 500 }],
    ['a text that is no JSON', { body: 'ok' }],
    ['JSON without the count', { body: {} }]
  ])('says the request failed for %s', async (_name, params) => {
    expect(await sendHistoryChanges({ changes: [], fetch: answer(params) })).toEqual({
      isOk: false,
      failure: 'failed'
    });
  });
});
