import { SOCIAL_PROVIDERS } from '../constants';
import {
  ACCOUNT_BUTTON_LABEL_PREFIXES,
  CONNECTED_WITH_PREFIX,
  DETAILS_SEPARATOR,
  ELIDING_INITIAL,
  PROVIDER_NAMES
} from '../lazyConstants';
import type { AccountUser, SocialProvider } from '../types';

/** The locale of the texts of the app, for the capital of an initial. */
const LOCALE = 'fr';

/** Tells whether a value is an object whose fields can be read. */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Reads a field of text, trimmed: `''` for a missing field or one of another type. */
const readText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** Reads the service of a session, `null` for one the app does not offer. */
const readProvider = (value: unknown): SocialProvider | null =>
  SOCIAL_PROVIDERS.find(provider => provider === value) ?? null;

/**
 * Reads the answer of `/api/auth/get-session`: the user and the service of the session, or
 * nothing for a visitor whose session ended.
 *
 * @param body - The JSON of the answer, of any shape.
 * @returns The user, or `null` without a session or for an answer without an e-mail address. A
 * missing name falls back on the address, a missing first name on the first word of the name.
 * @example
 * parseSession({ user: { name: 'Ada Lovelace', email: 'ada@example.org' }, session: {} });
 * // { name: 'Ada Lovelace', email: 'ada@example.org', displayName: 'Ada', provider: null }
 */
export const parseSession = (body: unknown): AccountUser | null => {
  const user = isRecord(body) && isRecord(body.user) ? body.user : null;
  const session = isRecord(body) && isRecord(body.session) ? body.session : null;
  const email = readText(user?.email);

  if (email === '') {
    return null;
  }

  const name = readText(user?.name) || email;

  return {
    name,
    email,
    displayName: readText(user?.displayName) || name.split(/\s+/)[0],
    provider: readProvider(session?.provider)
  };
};

/**
 * Gives the initial that the avatar shows in place of a photo, which the app never loads (decision
 * 0017): the first character of the name, in capitals.
 *
 * @param name - The name of the user.
 * @returns One character, an emoji or an accented letter included, or `''` for an empty name.
 * @example
 * getInitial('adam'); // 'A'
 * getInitial('Élise'); // 'É'
 */
export const getInitial = (name: string) => {
  const [first = ''] = Array.from(name.trim());

  return first.toLocaleUpperCase(LOCALE);
};

/**
 * Gives the line under the name of the user in the menu and on « Mon compte »: the e-mail address
 * and the service of the session, « adam@issoufi.fr · connecté avec Google » (M13).
 *
 * @param user - The signed-in user.
 * @returns The line, the e-mail address alone when the session does not say its service.
 */
export const describeAccount = (user: AccountUser) =>
  user.provider === null
    ? user.email
    : `${user.email}${DETAILS_SEPARATOR}${CONNECTED_WITH_PREFIX} ${PROVIDER_NAMES[user.provider]}`;

/**
 * Gives the name of the avatar button: « Compte d'Adam Issoufi » (MainSignedIn mockup), « Compte
 * de Paul Martin » before a consonant.
 *
 * @param user - The signed-in user.
 * @returns The name of the button.
 */
export const getAccountButtonLabel = (user: AccountUser) => {
  const elides = ELIDING_INITIAL.test(user.name);
  const prefix = elides
    ? ACCOUNT_BUTTON_LABEL_PREFIXES.beforeVowel
    : ACCOUNT_BUTTON_LABEL_PREFIXES.beforeConsonant;

  return `${prefix}${user.name}`;
};
