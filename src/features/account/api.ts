import { AUTH_PATHS } from './lazyConstants';
import {
  startSettingsSync as startSettingsSyncWith,
  type StartSettingsSyncParams
} from './settingsSync/start';
import type { AccountUser, SocialProvider } from './types';
import { buildSignInAddresses } from './utils/signInAddresses';
import { parseSession } from './utils/user';

/**
 * The client of the routes of Better Auth in the Worker (docs/deployment.md, « Accounts »), a few
 * calls of `fetch` on the origin of the app, which the store loads with `import()` only once a
 * visitor signs in or comes back signed in: a visitor who never signed in loads none of it.
 */

/** The `fetch` of the window, which the tests replace. */
export type Fetch = typeof fetch;

/** Parameters shared by every call. */
interface RequestParams {
  /** The `fetch` to call. @default the `fetch` of the window */
  fetch?: Fetch;
}

/** Parameters of {@link requestSignIn}. */
export interface RequestSignInParams extends RequestParams {
  /** The service of the button pressed. */
  provider: SocialProvider;
  /** The address of the screen the sign-in starts from, as `location.href`. */
  href: string;
  /**
   * Whether the sign-in leads to « Mon compte » rather than back to the screen of origin (#260).
   * @default false
   */
  returnsToAccount?: boolean;
}

/** Parameters of {@link requestDisplayNameChange}. */
export interface RequestDisplayNameChangeParams extends RequestParams {
  /** The new first name shown in the shared sessions. */
  displayName: string;
}

/** Parameters of {@link requestSettingsChange}. */
export interface RequestSettingsChangeParams extends RequestParams {
  /** The JSON text of the settings to keep; `null` clears them, once their sync is off. */
  settings: string | null;
}

/** The headers of a request that sends JSON. */
const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** Parameters of {@link post}. */
interface PostParams extends RequestParams {
  /** The path of the route. */
  path: string;
  /** The body, sent as JSON. @default {} */
  body?: unknown;
}

/**
 * Sends JSON to a route of Better Auth, which keeps a form from posting itself (`form-action
 * 'none'` of the Content-Security-Policy, decision 0017).
 *
 * @returns The answer.
 * @throws Error when the network fails or the Worker answers with an error.
 */
const post = async ({ path, body = {}, fetch: send = fetch }: PostParams) => {
  const response = await send(path, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(`POST ${path} answered ${response.status}.`);
  }

  return response;
};

/**
 * Asks the Worker for the session of this browser.
 *
 * @param params - The `fetch` to call.
 * @returns The signed-in user, or `null` when the session ended or never began.
 * @throws Error when the network fails or the Worker answers with an error, such as a 503.
 */
export const requestSession = async ({
  fetch: send = fetch
}: RequestParams = {}): Promise<AccountUser | null> => {
  const response = await send(AUTH_PATHS.session, { headers: { Accept: 'application/json' } });

  if (!response.ok) {
    throw new Error(`GET ${AUTH_PATHS.session} answered ${response.status}.`);
  }

  return parseSession(await response.json());
};

/**
 * Starts a sign-in with Google or GitHub: the Worker gives the address of the service, which the
 * app then opens, and that sends the user back to the screen of origin (I30 of `REPONSES.md`), or
 * to « Mon compte » for a visitor who opened it (#260).
 *
 * @param params - The service, the address of the screen of origin, whether the sign-in leads to
 * « Mon compte », and the `fetch` to call.
 * @returns The address of the sign-in page of the service.
 * @throws Error when the network fails, the Worker refuses, or its answer holds no address.
 */
export const requestSignIn = async ({
  provider,
  href,
  returnsToAccount,
  fetch: send
}: RequestSignInParams) => {
  const response = await post({
    path: AUTH_PATHS.signIn,
    body: {
      provider,
      ...buildSignInAddresses({ provider, href, returnsToAccount }),
      disableRedirect: true
    },
    fetch: send
  });
  const body: unknown = await response.json();
  const url = typeof body === 'object' && body !== null && 'url' in body ? body.url : null;

  if (typeof url !== 'string' || url === '') {
    throw new Error(`POST ${AUTH_PATHS.signIn} gave no address.`);
  }

  return url;
};

/**
 * Signs out: the Worker deletes the session and its cookie.
 *
 * @param params - The `fetch` to call.
 * @throws Error when the network fails or the Worker refuses.
 */
export const requestSignOut = async ({ fetch: send }: RequestParams = {}) => {
  await post({ path: AUTH_PATHS.signOut, fetch: send });
};

/**
 * Changes the first name shown in the shared sessions, which the Worker cleans and keeps.
 *
 * @param params - The new first name and the `fetch` to call.
 * @throws Error when the network fails or the Worker refuses.
 */
export const requestDisplayNameChange = async ({
  displayName,
  fetch: send
}: RequestDisplayNameChangeParams) => {
  await post({ path: AUTH_PATHS.updateUser, body: { displayName }, fetch: send });
};

/**
 * Keeps the settings of the account, which the Worker cleans, or clears them once their sync is
 * off.
 *
 * @param params - The JSON text of the settings, or `null`, and the `fetch` to call.
 * @throws Error when the network fails or the Worker refuses.
 */
export const requestSettingsChange = async ({
  settings,
  fetch: send
}: RequestSettingsChangeParams) => {
  await post({ path: AUTH_PATHS.updateUser, body: { settings }, fetch: send });
};

/**
 * Deletes the account: the Worker deletes the user, its sessions and its accounts at once.
 *
 * @param params - The `fetch` to call.
 * @throws Error when the network fails or the Worker refuses.
 */
export const requestAccountDeletion = async ({ fetch: send }: RequestParams = {}) => {
  await post({ path: AUTH_PATHS.deleteUser, fetch: send });
};

// The sync of the account history joins this chunk, which a signed-in user loads as the page
// opens, and the import dialog reaches it here too: a chunk of the sync shared by two chunks made
// the bundler split the modules shared with the main script into more chunks, which took the
// first page about 290 bytes over its budget.
export {
  declineImport,
  importDeviceHistory,
  readImportOffer,
  startHistorySync
} from '../history/sync/start';

/**
 * Starts the sync of the settings of the account, or syncs them again, at each check of the
 * session: the trigger of the sync of the history calls it with the same parameters.
 *
 * @param params - The user, the storage and the store.
 * @returns Once the settings synced, whatever the outcome.
 */
export const startSettingsSync = (params: Omit<StartSettingsSyncParams, 'send'>) =>
  startSettingsSyncWith({ ...params, send: settings => requestSettingsChange({ settings }) });
