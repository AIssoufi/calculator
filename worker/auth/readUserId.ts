import type { Auth } from './createAuth';

/** Parameters of {@link readUserId}. */
export interface ReadUserIdParams {
  /** The instance of Better Auth. */
  auth: Auth;
  /** The headers of the request, whose cookie holds the session. */
  headers: Headers;
}

/**
 * Reads who sends a request of the API, from the session cookie that Better Auth set at sign-in
 * (decision 0017), so that a route of the history answers with that user's rows only.
 *
 * @returns The identifier of the user, or `null` without a session, or with one that ended.
 */
export const readUserId = async ({ auth, headers }: ReadUserIdParams): Promise<string | null> => {
  const session = await auth.api.getSession({ headers });

  return session?.user.id ?? null;
};
