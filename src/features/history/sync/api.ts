import { HISTORY_API_PATH, HISTORY_SINCE_PARAM } from '../constants';
import type { HistoryChangesRequest, HistoryEntry } from '../types';
import { READ_JSON_HEADERS, SEND_JSON_HEADERS, UNAUTHORIZED_STATUS } from './constants';
import type { ChangesResult, FailedSyncResult, WriteResult } from './types';
import { parseChangesResponse, parseWriteResponse } from './utils/response';

/**
 * The client of the routes of the history in the Worker (docs/deployment.md, « History »), which
 * the sync loads with `import()` once the user signed in. Each call gives a result rather than
 * throwing, so that the sync tells an offline browser from an ended session.
 */

/** The `fetch` of the window, which the tests replace. */
export type Fetch = typeof fetch;

/** Parameters of {@link requestHistoryChanges}. */
export interface RequestHistoryChangesParams {
  /** The stamp of the last change received; `0` asks for the whole history. */
  since: number;
  /** The `fetch` to call. @default the `fetch` of the window */
  fetch?: Fetch;
}

/** Parameters of {@link sendHistoryChanges}. */
export interface SendHistoryChangesParams {
  /** The changes, at most `MAX_CHANGES_PER_REQUEST`, which the Worker refuses past it. */
  changes: readonly HistoryEntry[];
  /** The `fetch` to call. @default the `fetch` of the window */
  fetch?: Fetch;
}

/** Parameters of {@link callWorker}. */
interface CallWorkerParams<Value> {
  /** Sends the request. */
  send: () => Promise<Response>;
  /** Reads the JSON of the answer; `null` for an answer that does not read. */
  read: (body: unknown) => Value | null;
}

/** The result of a request that failed. */
const fail = (failure: FailedSyncResult['failure']): FailedSyncResult => ({ isOk: false, failure });

/**
 * Sends a request to the Worker and reads its answer.
 *
 * @returns The value read, or why it failed: `offline` when the network fails, `signedOut` for a
 * 401, `failed` for any other error or an answer that does not read.
 */
const callWorker = async <Value>({
  send,
  read
}: CallWorkerParams<Value>): Promise<{ isOk: true; value: Value } | FailedSyncResult> => {
  let response: Response;

  try {
    response = await send();
  } catch {
    return fail('offline');
  }

  if (response.status === UNAUTHORIZED_STATUS) {
    return fail('signedOut');
  }

  if (!response.ok) {
    return fail('failed');
  }

  try {
    const value = read(await response.json());

    return value === null ? fail('failed') : { isOk: true, value };
  } catch {
    return fail('failed');
  }
};

/**
 * Asks the Worker for the changes of the account history made since a stamp, oldest first.
 *
 * @returns The changes, the stamp to send next time and whether they hold the whole history, or
 * why the request failed.
 * @example
 * await requestHistoryChanges({ since: 0 }); // { isOk: true, changes: { entries, cursor, … } }
 */
export const requestHistoryChanges = async ({
  since,
  fetch: send = fetch
}: RequestHistoryChangesParams): Promise<ChangesResult> => {
  const query = new URLSearchParams({ [HISTORY_SINCE_PARAM]: String(since) });
  const result = await callWorker({
    send: () =>
      send(`${HISTORY_API_PATH}?${query}`, { headers: READ_JSON_HEADERS, cache: 'no-store' }),
    read: parseChangesResponse
  });

  return result.isOk ? { isOk: true, changes: result.value } : result;
};

/**
 * Sends changes of the account history to the Worker, which stamps them as it receives them.
 *
 * @returns How many changes the Worker kept, or why the request failed.
 * @example
 * await sendHistoryChanges({ changes: [entry] }); // { isOk: true, written: 1 }
 */
export const sendHistoryChanges = async ({
  changes,
  fetch: send = fetch
}: SendHistoryChangesParams): Promise<WriteResult> => {
  const body: HistoryChangesRequest = { changes: [...changes] };
  const result = await callWorker({
    send: () =>
      send(HISTORY_API_PATH, {
        method: 'POST',
        headers: SEND_JSON_HEADERS,
        body: JSON.stringify(body)
      }),
    read: parseWriteResponse
  });

  return result.isOk ? { isOk: true, written: result.value } : result;
};
