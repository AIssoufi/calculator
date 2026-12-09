import { betterAuth, type BetterAuthOptions } from 'better-auth';

import type { Env } from '../types';
import {
  AUTH_BASE_PATH,
  DISCARDED_FIELDS,
  SESSION_FRESH_AGE_S,
  SOCIAL_PROVIDER_IDS
} from './constants';
import {
  getCallbackProvider,
  getFirstName,
  normalizeDisplayName,
  normalizeSettings,
  withoutFields
} from './utils';

/** An id of {@link SOCIAL_PROVIDER_IDS}. */
export type SocialProviderId = (typeof SOCIAL_PROVIDER_IDS)[number];

/** The OAuth client of a sign-in service. */
interface ProviderCredentials {
  /** The id of the client. */
  clientId: string;
  /** Its secret. */
  clientSecret: string;
}

/** The secrets of the accounts, read from the bindings of the Worker. */
export interface AuthSecrets {
  /** The secret that signs the cookies and encrypts the state of the sign-in. */
  secret: string;
  /** The clients of the services whose id and secret are both set, by service. */
  providers: Partial<Record<SocialProviderId, ProviderCredentials>>;
}

/** Parameters of {@link createAuth}. */
export interface CreateAuthParams {
  /** The database: the D1 binding in the Worker, a `node:sqlite` database in the tests. */
  database: BetterAuthOptions['database'];
  /** The secrets of the accounts. */
  secrets: AuthSecrets;
  /** The origin of the site that received the request, such as `https://calculator.issoufi.fr`. */
  baseURL: string;
}

/**
 * Reads the client of a service from two bindings of the Worker.
 *
 * @param credentials - The id and the secret, each missing when its binding is not set.
 * @returns The client, or `undefined` when its id or its secret is missing or empty.
 */
const readProvider = ({
  clientId,
  clientSecret
}: Partial<ProviderCredentials>): ProviderCredentials | undefined => {
  if (!clientId || !clientSecret) {
    return undefined;
  }

  return { clientId, clientSecret };
};

/**
 * Reads the secrets of the accounts from the bindings of the Worker (docs/deployment.md,
 * « Accounts »).
 *
 * @param env - The bindings of the Worker.
 * @returns The secrets, or `null` when the secret of Better Auth is missing, as on a preview that
 * was never given one: the accounts are then off.
 * @example
 * readAuthSecrets({ ASSETS, BETTER_AUTH_SECRET: 's', GITHUB_CLIENT_ID: 'i', GITHUB_CLIENT_SECRET: 'c' });
 * // { secret: 's', providers: { github: { clientId: 'i', clientSecret: 'c' } } }
 */
export const readAuthSecrets = (env: Env): AuthSecrets | null => {
  if (!env.BETTER_AUTH_SECRET) {
    return null;
  }

  const google = readProvider({
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET
  });
  const github = readProvider({
    clientId: env.GITHUB_CLIENT_ID,
    clientSecret: env.GITHUB_CLIENT_SECRET
  });

  return {
    secret: env.BETTER_AUTH_SECRET,
    providers: { ...(google && { google }), ...(github && { github }) }
  };
};

/**
 * The hooks that keep only what the privacy page promises (decision 0017, R13): the name, the
 * e-mail address, the first name shown in the sessions, the settings while their sync is on, and
 * for each session the service it was opened with. They drop the fields of
 * {@link DISCARDED_FIELDS} before each write, which the database refuses anyway, and keep the
 * known settings alone.
 */
const PRIVACY_HOOKS: BetterAuthOptions['databaseHooks'] = {
  user: {
    create: {
      before: async user => ({
        data: {
          ...withoutFields({ data: user, fields: DISCARDED_FIELDS.user }),
          displayName: getFirstName(user.name) ?? null
        }
      })
    },
    update: {
      before: async user => ({
        data: {
          ...withoutFields({ data: user, fields: DISCARDED_FIELDS.user }),
          ...('displayName' in user && { displayName: normalizeDisplayName(user.displayName) }),
          ...('settings' in user && { settings: normalizeSettings(user.settings) })
        }
      })
    }
  },
  session: {
    create: {
      before: async (session, context) => ({
        data: {
          ...withoutFields({ data: session, fields: DISCARDED_FIELDS.session }),
          provider: getCallbackProvider(context) ?? null
        }
      })
    },
    update: {
      before: async session => ({
        data: withoutFields({ data: session, fields: DISCARDED_FIELDS.session })
      })
    }
  },
  account: {
    create: {
      before: async account => ({
        data: withoutFields({ data: account, fields: DISCARDED_FIELDS.account })
      })
    },
    update: {
      before: async account => ({
        data: withoutFields({ data: account, fields: DISCARDED_FIELDS.account })
      })
    }
  }
};

/**
 * Creates the Better Auth of the accounts (decision 0017): sign-in with Google and GitHub only,
 * under `/api/auth`, with the session in an `HttpOnly`, `SameSite=Lax` cookie, `Secure` on HTTPS,
 * no telemetry, no IP address, and the hooks that keep only what the privacy page promises. The
 * user gets a `displayName`, the first name that the shared sessions show, and `settings`, the
 * settings its browsers share once their sync is on, and each session the service it was opened
 * with, for « connecté avec Google ».
 *
 * @param params - The database, the secrets and the origin of the site.
 * @returns The instance of Better Auth, whose `handler` answers the requests of `/api/auth`.
 */
export const createAuth = ({ database, secrets, baseURL }: CreateAuthParams) =>
  betterAuth({
    appName: 'Calculatrice',
    baseURL,
    basePath: AUTH_BASE_PATH,
    secret: secrets.secret,
    database,
    socialProviders: secrets.providers,
    telemetry: { enabled: false },
    user: {
      additionalFields: {
        displayName: { type: 'string', required: false },
        settings: { type: 'string', required: false }
      },
      deleteUser: { enabled: true }
    },
    session: {
      additionalFields: { provider: { type: 'string', required: false, input: false } },
      freshAge: SESSION_FRESH_AGE_S
    },
    advanced: {
      ipAddress: { disableIpTracking: true },
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' }
    },
    databaseHooks: PRIVACY_HOOKS
  });

/** The instance of Better Auth that {@link createAuth} makes. */
export type Auth = ReturnType<typeof createAuth>;
