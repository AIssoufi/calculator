import { SESSION_SOCKET_PATH_PREFIX } from '../../src/features/session/constants';
import { isRandomId } from '../../src/features/session/protocol';
import type { ClosedMessage } from '../../src/features/session/types';
import { FORBIDDEN_STATUS } from '../constants';
import type { Env } from '../types';
import { withSecurityHeaders } from '../utils';
import {
  MONITOR_SESSION_ID,
  NORMAL_CLOSURE_CODE,
  SESSION_CLOSED_REASON,
  SWITCHING_PROTOCOLS_STATUS,
  UPGRADE_REQUIRED_STATUS,
  WEBSOCKET_UPGRADE
} from './constants';
import { createUnavailableMessage } from './utils/unavailable';

/** Parameters of {@link connectToSession}. */
export interface ConnectToSessionParams {
  /** The request received. */
  request: Request;
  /** The bindings of the Worker. */
  env: Env;
  /** Identifier of the session, from the path of the request. */
  sessionId: string;
}

/**
 * Reads the identifier of a session from the path where a browser opens its WebSocket.
 *
 * @param pathname - The path of the request.
 * @returns The identifier, or `null` for any other path, such as an identifier that is not one of
 * 128 bits in base64url, or the session of the uptime monitor, {@link MONITOR_SESSION_ID}, which
 * no browser opens.
 * @example
 * getSessionId('/session/q7Hk2Lm9Xa4TbN8vRc3PwE'); // 'q7Hk2Lm9Xa4TbN8vRc3PwE'
 * getSessionId('/session/7f3a9c'); // null
 * getSessionId('/session/0000000000000000000000'); // null
 */
export const getSessionId = (pathname: string): string | null => {
  if (!pathname.startsWith(SESSION_SOCKET_PATH_PREFIX)) {
    return null;
  }

  const sessionId = pathname.slice(SESSION_SOCKET_PATH_PREFIX.length);
  const isBrowserSession = isRandomId(sessionId) && sessionId !== MONITOR_SESSION_ID;

  return isBrowserSession ? sessionId : null;
};

/**
 * Opens the WebSocket of a browser in the Worker itself, only to tell it why the sessions cannot
 * run, then closes it. A browser reads nothing of a WebSocket refused with a status such as 503
 * but a failure, so only a message can tell it to come back at 00:00 UTC.
 */
const tellUnavailable = (message: ClosedMessage): Response => {
  const [client, server] = Object.values(new WebSocketPair());

  server.accept();
  server.send(JSON.stringify(message));
  server.close(NORMAL_CLOSURE_CODE, SESSION_CLOSED_REASON);

  return new Response(null, { status: SWITCHING_PROTOCOLS_STATUS, webSocket: client });
};

/**
 * Hands the WebSocket of a browser to the Durable Object of its session, which the identifier
 * names (decision 0016). A request that does not open a WebSocket gets a 426 status, and one sent
 * by a page of another site a 403 status, so that no other site opens a session in the name of a
 * visitor. When the Durable Object cannot be reached, such as past a daily limit of the Workers
 * Free plan, the browser gets a WebSocket that tells it the sessions are unavailable, and until
 * when.
 *
 * @returns The answer of the session, which carries the WebSocket, or the refusal.
 */
export const connectToSession = async ({
  request,
  env,
  sessionId
}: ConnectToSessionParams): Promise<Response> => {
  const isWebSocket = request.headers.get('Upgrade')?.toLowerCase() === WEBSOCKET_UPGRADE;

  if (!isWebSocket) {
    return withSecurityHeaders(
      new Response(null, {
        status: UPGRADE_REQUIRED_STATUS,
        headers: { Upgrade: WEBSOCKET_UPGRADE }
      })
    );
  }

  const origin = request.headers.get('Origin');
  const isFromAnotherSite = origin !== null && origin !== new URL(request.url).origin;

  if (isFromAnotherSite) {
    return withSecurityHeaders(new Response(null, { status: FORBIDDEN_STATUS }));
  }

  try {
    return await env.SESSIONS.getByName(sessionId).fetch(request);
  } catch (error) {
    console.error('The Durable Object of a session could not be reached.', error);

    return tellUnavailable(createUnavailableMessage({ error, now: Date.now() }));
  }
};
