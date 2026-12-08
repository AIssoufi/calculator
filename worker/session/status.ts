import { SERVICE_UNAVAILABLE_STATUS } from '../constants';
import type { Env } from '../types';
import { withSecurityHeaders } from '../utils';
import {
  METHOD_NOT_ALLOWED_STATUS,
  MONITOR_SESSION_ID,
  SESSIONS_STATUS_CACHE_CONTROL,
  SESSIONS_STATUS_METHODS,
  SESSIONS_STATUS_PATH,
  SESSIONS_UP_STATUS
} from './constants';

/** Parameters of {@link serveSessionsStatus}. */
export interface ServeSessionsStatusParams {
  /** The request received at {@link SESSIONS_STATUS_PATH}. */
  request: Request;
  /** The bindings of the Worker. */
  env: Env;
}

/** Parameters of {@link createStatusResponse}. */
interface CreateStatusResponseParams {
  /** The status of the answer. */
  status: number;
  /** Headers of the answer, besides its cache and the security headers. */
  headers?: Record<string, string>;
}

/**
 * Tells whether a path is the one where the uptime monitor asks whether the sessions run.
 *
 * @param pathname - The path of the request.
 * @returns Whether the path is {@link SESSIONS_STATUS_PATH}, exactly.
 * @example
 * isSessionsStatusPath('/session/0000000000000000000000/status'); // true
 * isSessionsStatusPath('/session/q7Hk2Lm9Xa4TbN8vRc3PwE/status'); // false
 */
export const isSessionsStatusPath = (pathname: string) => pathname === SESSIONS_STATUS_PATH;

/** Builds an answer without a body, with the security headers and no cache. */
const createStatusResponse = ({ status, headers = {} }: CreateStatusResponseParams) =>
  withSecurityHeaders(
    new Response(null, {
      status,
      headers: { 'Cache-Control': SESSIONS_STATUS_CACHE_CONTROL, ...headers }
    })
  );

/**
 * Answers the uptime monitor of the sessions (#286), which a WebSocket cannot serve: it reads the
 * storage of the Durable Object of the session {@link MONITOR_SESSION_ID}, one object and one
 * row, and writes nothing. A 200 status says that the sessions run, and a 503 status that the
 * object or its storage failed, such as past a daily limit of the Workers Free plan. Any method
 * but `GET` and `HEAD` gets a 405 status without reaching the object.
 *
 * @returns The answer, without a body, with the security headers and no cache.
 */
export const serveSessionsStatus = async ({
  request,
  env
}: ServeSessionsStatusParams): Promise<Response> => {
  const isAllowedMethod = SESSIONS_STATUS_METHODS.includes(request.method);

  if (!isAllowedMethod) {
    return createStatusResponse({
      status: METHOD_NOT_ALLOWED_STATUS,
      headers: { Allow: SESSIONS_STATUS_METHODS.join(', ') }
    });
  }

  try {
    await env.SESSIONS.getByName(MONITOR_SESSION_ID).checkStorage();

    return createStatusResponse({ status: SESSIONS_UP_STATUS });
  } catch (error) {
    console.error('The Durable Object of the uptime monitor could not be read.', error);

    return createStatusResponse({ status: SERVICE_UNAVAILABLE_STATUS });
  }
};
