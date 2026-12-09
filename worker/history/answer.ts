import {
  DELETION_MARK_LIFETIME_MS,
  HISTORY_EXPORT_PATH,
  HISTORY_SINCE_PARAM,
  HISTORY_TIME_ZONE_PARAM,
  MAX_CHANGES_PER_REQUEST
} from '../../src/features/history/constants';
import type {
  HistoryChangesResponse,
  HistoryEntry,
  HistoryWriteResponse
} from '../../src/features/history/types';
import { toHistoryEntry } from '../../src/features/history/utils/parse';
import { NO_STORE_CACHE_CONTROL } from '../constants';
import {
  BAD_REQUEST_STATUS,
  CSV_CONTENT_DISPOSITION,
  CSV_CONTENT_TYPE,
  EXPORT_METHODS,
  HISTORY_METHODS,
  JSON_CONTENT_TYPE,
  MAX_ENTRY_ID_LENGTH,
  MAX_REQUEST_BYTES,
  METHOD_NOT_ALLOWED_STATUS,
  PAYLOAD_TOO_LARGE_STATUS,
  UNAUTHORIZED_STATUS,
  UNSUPPORTED_MEDIA_TYPE_STATUS
} from './constants';
import { formatHistoryCsv, readTimeZone } from './csv';
import { type HistoryDatabase, readChanges, readShownEntries, writeChanges } from './database';

/** Parameters of {@link answerHistoryRequest}. */
export interface AnswerHistoryRequestParams {
  /** A request of `/api/history` or `/api/history/export`. */
  request: Request;
  /** The database of the accounts. */
  database: HistoryDatabase;
  /** The signed-in user, or `null` without a session. */
  userId: string | null;
  /** The time of the server, in milliseconds since the epoch. */
  now: number;
}

/** Parameters of a route, once the user is known. */
interface RouteParams extends Omit<AnswerHistoryRequestParams, 'userId'> {
  /** The signed-in user. */
  userId: string;
}

/** Parameters of {@link createEmptyResponse}. */
interface CreateEmptyResponseParams {
  /** The status of the answer. */
  status: number;
  /** Headers besides the cache, such as `Allow`. */
  headers?: Record<string, string>;
}

/** The changes of a body of `POST /api/history`, or the status that refuses it. */
type ReadBodyResult = { changes: HistoryEntry[] } | { status: number };

/** Builds an answer without a body, never kept by a cache. */
const createEmptyResponse = ({ status, headers = {} }: CreateEmptyResponseParams) =>
  new Response(null, { status, headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL, ...headers } });

/** Builds a JSON answer, never kept by a cache. */
const createJsonResponse = (body: HistoryChangesResponse | HistoryWriteResponse) =>
  Response.json(body, { headers: { 'Cache-Control': NO_STORE_CACHE_CONTROL } });

/** Tells whether a value is an object whose fields can be read. */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Reads the stamp of `GET /api/history?since=`.
 *
 * @param value - The parameter, or `null` without one.
 * @returns The stamp; `0`, the whole history, without one or for a value that is not a positive
 * whole number.
 * @example
 * readSince('1765290000000'); // 1765290000000
 * readSince('abc'); // 0
 */
export const readSince = (value: string | null): number => {
  const since = Number(value);
  const isStamp = Number.isSafeInteger(since) && since > 0;

  return isStamp ? since : 0;
};

/**
 * Reads a change sent by a browser as the local storage reads an entry: its note cleaned, an
 * author that does not read left out, and a deletion mark kept with its identifier and its dates
 * only.
 *
 * @param value - Any value of the list `changes`.
 * @returns The change, or `null` when it does not read, or when its identifier is too long.
 */
export const toChange = (value: unknown): HistoryEntry | null => {
  const entry = toHistoryEntry(value);
  const hasValidId = entry !== null && entry.id.length <= MAX_ENTRY_ID_LENGTH;

  return hasValidId ? entry : null;
};

/**
 * Keeps the last change of each entry of a body, in the place of the first: a browser sends one
 * change per entry, but a script could send several.
 */
const keepLastChangeOfEachEntry = (changes: readonly HistoryEntry[]) => [
  ...new Map(changes.map(change => [change.id, change])).values()
];

/** Tells whether a request declares a JSON body, which no form of another site can send. */
const isJsonRequest = (request: Request) => {
  const [type = ''] = (request.headers.get('Content-Type') ?? '').split(';');

  return type.trim().toLowerCase() === JSON_CONTENT_TYPE;
};

/**
 * Reads the body of `POST /api/history`: `{ changes }`, a list of at most 100 changes. A change that
 * does not read is left out, the others kept.
 *
 * @returns The changes, or a status: 415 for a body that is not JSON, 413 for one too large or with
 * too many changes, 400 for one that does not read.
 */
const readBody = async (request: Request): Promise<ReadBodyResult> => {
  if (!isJsonRequest(request)) {
    return { status: UNSUPPORTED_MEDIA_TYPE_STATUS };
  }

  const declaredBytes = Number(request.headers.get('Content-Length') ?? 0);

  if (declaredBytes > MAX_REQUEST_BYTES) {
    return { status: PAYLOAD_TOO_LARGE_STATUS };
  }

  const buffer = await request.arrayBuffer();

  if (buffer.byteLength > MAX_REQUEST_BYTES) {
    return { status: PAYLOAD_TOO_LARGE_STATUS };
  }

  let body: unknown;

  try {
    body = JSON.parse(new TextDecoder().decode(buffer));
  } catch {
    return { status: BAD_REQUEST_STATUS };
  }

  const changes = isRecord(body) ? body.changes : undefined;

  if (!Array.isArray(changes)) {
    return { status: BAD_REQUEST_STATUS };
  }

  if (changes.length > MAX_CHANGES_PER_REQUEST) {
    return { status: PAYLOAD_TOO_LARGE_STATUS };
  }

  const readChangesList = changes.flatMap(value => {
    const change = toChange(value);

    return change === null ? [] : [change];
  });

  return { changes: keepLastChangeOfEachEntry(readChangesList) };
};

/**
 * Answers `GET /api/history?since=`: the changes stamped after `since`, and the stamp to send next
 * time. A stamp older than the purge of the deletion marks, or none, gives the whole history, since
 * the browser may have missed marks purged since.
 */
const answerChanges = async ({ request, database, userId, now }: RouteParams) => {
  const since = readSince(new URL(request.url).searchParams.get(HISTORY_SINCE_PARAM));
  const isFullHistory = since === 0 || since < now - DELETION_MARK_LIFETIME_MS;
  const readFrom = isFullHistory ? 0 : since;
  const entries = await readChanges({ database, userId, since: readFrom });
  const cursor = entries.at(-1)?.updatedAt ?? readFrom;

  return createJsonResponse({ entries, cursor, isFullHistory });
};

/** Answers `POST /api/history`: writes the changes that read, and says how many. */
const answerWrite = async ({ request, database, userId, now }: RouteParams) => {
  const body = await readBody(request);

  if ('status' in body) {
    return createEmptyResponse({ status: body.status });
  }

  if (body.changes.length > 0) {
    await writeChanges({ database, userId, changes: body.changes, now });
  }

  return createJsonResponse({ written: body.changes.length });
};

/** Answers the export: the history of the account as a CSV file to save. */
const answerExport = async ({ request, database, userId }: RouteParams) => {
  const timeZone = readTimeZone(new URL(request.url).searchParams.get(HISTORY_TIME_ZONE_PARAM));
  const entries = await readShownEntries({ database, userId });

  return new Response(formatHistoryCsv({ entries, timeZone }), {
    headers: {
      'Content-Type': CSV_CONTENT_TYPE,
      'Content-Disposition': CSV_CONTENT_DISPOSITION,
      'Cache-Control': NO_STORE_CACHE_CONTROL
    }
  });
};

/**
 * Answers a request of the history of an account (decision 0018):
 * - `GET /api/history?since=` gives the changes since a stamp;
 * - `POST /api/history` receives the changes of a browser, which the server stamps;
 * - `GET /api/history/export` gives the history as a CSV file, the Content-Security-Policy
 *   refusing a `blob:` download (R10).
 *
 * A request without a session gets a 401 status, another method a 405 status with `Allow`.
 *
 * @returns The answer, never kept by a cache.
 */
export const answerHistoryRequest = async ({
  request,
  database,
  userId,
  now
}: AnswerHistoryRequestParams): Promise<Response> => {
  const isExport = new URL(request.url).pathname === HISTORY_EXPORT_PATH;
  const methods = isExport ? EXPORT_METHODS : HISTORY_METHODS;

  if (!methods.includes(request.method)) {
    return createEmptyResponse({
      status: METHOD_NOT_ALLOWED_STATUS,
      headers: { Allow: methods.join(', ') }
    });
  }

  if (userId === null) {
    return createEmptyResponse({ status: UNAUTHORIZED_STATUS });
  }

  const routeParams = { request, database, userId, now };

  if (isExport) {
    return answerExport(routeParams);
  }

  return request.method === 'POST' ? answerWrite(routeParams) : answerChanges(routeParams);
};
