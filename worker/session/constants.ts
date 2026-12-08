import { SESSION_SOCKET_PATH_PREFIX } from '../../src/features/session/constants';

/** Key of the storage of a session under which it keeps its state. */
export const SESSION_STORAGE_KEY = 'session';

/**
 * Key of the storage of a session under which it keeps the time of its last activity, apart from
 * its state, so that a cursor does not write the whole state.
 */
export const ACTIVITY_STORAGE_KEY = 'lastActivityAt';

/**
 * How often, at most, a session writes the time of its last activity to its storage. A cursor
 * moves up to 10 times a second, and each write counts in the rows that the Workers Free plan
 * allows a day; between two writes, the connections of the participants keep the exact time.
 */
export const ACTIVITY_WRITE_INTERVAL_MS = 60_000;

/**
 * How long a session that ended or closed keeps the reason, so that a guest who opens its link
 * later reads « Cette session est terminée » rather than « Cette session n'existe plus ». After
 * that, the session deletes everything it stored.
 */
export const CLOSED_SESSION_KEPT_MS = 24 * 60 * 60_000;

/** Close code of a connection that ends normally, after a message that says why. */
export const NORMAL_CLOSURE_CODE = 1000;

/** Close code of a connection that sent a message the session does not accept. */
export const POLICY_VIOLATION_CODE = 1008;

/** Reason of the closing of a connection that sent a message the session does not accept. */
export const INVALID_MESSAGE_REASON = 'Invalid message';

/** Reason of the closing of a connection whose participant opened a newer one. */
export const REPLACED_REASON = 'Replaced by a newer connection';

/** Reason of the closing of a connection after a message of type `closed`. */
export const SESSION_CLOSED_REASON = 'Session closed';

/**
 * Matches the error of an operation of a Durable Object past a daily limit of the Workers Free
 * plan. Cloudflare documents that such an operation "will fail with an error" until 00:00 UTC,
 * but not the text of that error, so this pattern guesses it from the words "free tier". An error
 * without them still tells the browsers that the sessions are unavailable, without the time when
 * they come back.
 */
export const FREE_TIER_ERROR_PATTERN = /free tier/i;

/** Length of a day in UTC, after which the daily limits of the Workers Free plan start again. */
export const UTC_DAY_MS = 24 * 60 * 60_000;

/** Status of an answer to a request that should have opened a WebSocket. */
export const UPGRADE_REQUIRED_STATUS = 426;

/** Status of the answer that hands the WebSocket of a session to the browser. */
export const SWITCHING_PROTOCOLS_STATUS = 101;

/** The value of the `Upgrade` header of a request that opens a WebSocket. */
export const WEBSOCKET_UPGRADE = 'websocket';

/**
 * The session that the uptime monitor reaches, made of zeros, which no browser can open: the
 * Worker refuses its WebSocket, so that its Durable Object never holds a session. A browser draws
 * the identifier of a session at random, so none ever picks this one.
 */
export const MONITOR_SESSION_ID = '0000000000000000000000';

/**
 * Where the uptime monitor asks whether the sessions run (#286): the status of the session
 * {@link MONITOR_SESSION_ID}, which reaches its Durable Object without writing to it.
 */
export const SESSIONS_STATUS_PATH = `${SESSION_SOCKET_PATH_PREFIX}${MONITOR_SESSION_ID}/status`;

/** The methods that {@link SESSIONS_STATUS_PATH} answers, as its `Allow` header lists them. */
export const SESSIONS_STATUS_METHODS: readonly string[] = ['GET', 'HEAD'];

/** Status of the answer of {@link SESSIONS_STATUS_PATH} when the sessions run. */
export const SESSIONS_UP_STATUS = 200;

/** Status of a request to {@link SESSIONS_STATUS_PATH} with another method. */
export const METHOD_NOT_ALLOWED_STATUS = 405;

/**
 * The cache header of the answers of {@link SESSIONS_STATUS_PATH}: no cache keeps one, so that
 * each check of the monitor reaches the Durable Object.
 */
export const SESSIONS_STATUS_CACHE_CONTROL = 'no-store';
