import { HISTORY_API_PATH, HISTORY_EXPORT_PATH } from '../../src/features/history/constants';
import { createAuth, readAuthSecrets, readUserId } from '../auth';
import type { Env } from '../types';
import { answerHistoryRequest } from './answer';

/** Parameters of {@link serveHistory}. */
export interface ServeHistoryParams {
  /** A request of a path of the history. */
  request: Request;
  /** The bindings of the Worker. */
  env: Env;
}

/**
 * Tells whether a path is a route of the history of the accounts.
 *
 * @param pathname - The path of the request.
 * @returns Whether it is `/api/history` or `/api/history/export`, exactly.
 * @example
 * isHistoryPath('/api/history'); // true
 * isHistoryPath('/api/history/other'); // false
 */
export const isHistoryPath = (pathname: string) =>
  pathname === HISTORY_API_PATH || pathname === HISTORY_EXPORT_PATH;

/**
 * Answers a request of the history of an account (decision 0018), for the user of its session
 * cookie, on the database of the Worker.
 *
 * @param params - The request and the bindings of the Worker.
 * @returns The answer, or `null` when the accounts are off: a Worker without its database or its
 * secret, as for `serveAuth`.
 */
export const serveHistory = async ({ request, env }: ServeHistoryParams) => {
  const secrets = readAuthSecrets(env);

  if (!secrets || !env.DB) {
    return null;
  }

  const auth = createAuth({ database: env.DB, secrets, baseURL: new URL(request.url).origin });
  const userId = await readUserId({ auth, headers: request.headers });

  return answerHistoryRequest({ request, database: env.DB, userId, now: Date.now() });
};
