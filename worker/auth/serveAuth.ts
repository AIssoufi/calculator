import type { Env } from '../types';
import { createAuth, readAuthSecrets } from './createAuth';

/** Parameters of {@link serveAuth}. */
export interface ServeAuthParams {
  /** A request of a path under `/api/auth`. */
  request: Request;
  /** The bindings of the Worker. */
  env: Env;
}

/**
 * Answers a request of the accounts with Better Auth (decision 0017), on the database and with the
 * secrets of the Worker, for the origin that received it: the production domain, or the address
 * of a preview.
 *
 * @param params - The request and the bindings of the Worker.
 * @returns The answer of Better Auth, or `null` when the accounts are off: a Worker without its
 * database or its secret, such as a preview that was never given them.
 */
export const serveAuth = async ({ request, env }: ServeAuthParams) => {
  const secrets = readAuthSecrets(env);

  if (!secrets || !env.DB) {
    return null;
  }

  const auth = createAuth({ database: env.DB, secrets, baseURL: new URL(request.url).origin });

  return auth.handler(request);
};
