import {
  parseAccountSettings,
  serializeAccountSettings
} from '../../src/features/account/utils/settings';
import { AUTH_BASE_PATH, CALLBACK_PATH_PATTERN, DISPLAY_NAME_MAX_LENGTH } from './constants';

/** A row that Better Auth is about to write, by the name of each field. */
export type Row = Record<string, unknown>;

/** Parameters of {@link withoutFields}. */
export interface WithoutFieldsParams {
  /** The row about to be written. */
  data: Row;
  /** The fields to leave out of the write. */
  fields: readonly string[];
}

/** Runs of spaces, tabs and line breaks, which a first name holds as one space. */
const WHITESPACE_RUN = /\s+/g;

/**
 * Marks fields of a row as absent, so that Better Auth leaves them out of its write: it merges the
 * row that a hook returns into its own, and skips each field whose value is `undefined`.
 *
 * @param params - The row, and the fields to leave out.
 * @returns The fields to merge into the row, each `undefined`.
 * @example
 * withoutFields({ data: { name: 'Ada', image: 'https://…' }, fields: ['image'] });
 * // { image: undefined }
 */
export const withoutFields = ({ data, fields }: WithoutFieldsParams): Row =>
  Object.fromEntries(fields.filter(field => field in data).map(field => [field, undefined]));

/**
 * Cleans a first name typed in « Mon compte » or read from Google or GitHub: one space between
 * words, none around, at most {@link DISPLAY_NAME_MAX_LENGTH} characters.
 *
 * @param value - The name, of any type, since it comes from a request.
 * @returns The cleaned name, or `undefined` for a value that is not a string or holds only spaces.
 * @example
 * normalizeDisplayName('  Ada   Lovelace '); // 'Ada Lovelace'
 * normalizeDisplayName('   '); // undefined
 */
export const normalizeDisplayName = (value: unknown) => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const name = Array.from(value.replace(WHITESPACE_RUN, ' ').trim())
    .slice(0, DISPLAY_NAME_MAX_LENGTH)
    .join('')
    .trim();

  return name === '' ? undefined : name;
};

/**
 * Cleans the settings that a browser writes: the JSON text of the known settings alone, the same
 * text the browser reads back, or `null` once the sync of the settings turns off, which keeps no
 * setting on the server (privacy page).
 *
 * @param value - The settings, of any type, since they come from a request.
 * @returns The text to keep, `null` to clear them, or `undefined` for a value that is neither
 * `null` nor the JSON text of an object, which leaves the column as it is.
 * @example
 * normalizeSettings('{"effects":"soft","theme":"dark"}'); // '{"effects":"soft"}'
 * normalizeSettings(null); // null
 * normalizeSettings('soft'); // undefined
 */
export const normalizeSettings = (value: unknown) => {
  if (value === null) {
    return null;
  }

  const settings = parseAccountSettings(value);

  return settings ? serializeAccountSettings(settings) : undefined;
};

/**
 * Gives the first name that the shared sessions show from the full name that Google or GitHub
 * gives: its first word, as « Adam » for « Adam Issoufi » in the Account mockup.
 *
 * @param name - The full name, of any type, since it comes from a service.
 * @returns The first word, or `undefined` when the name holds none.
 * @example
 * getFirstName('Adam Issoufi'); // 'Adam'
 * getFirstName(''); // undefined
 */
export const getFirstName = (name: unknown) => normalizeDisplayName(name)?.split(' ')[0];

/** The parts of the context of a route of Better Auth that tell which route runs. */
export interface RouteContext {
  /** The path of the route, such as `/callback/:id` or `/callback/github`. */
  path?: string;
  /** The parameters of the path, such as `{ id: 'github' }`. */
  params?: unknown;
}

/**
 * Gives the service that a request of Better Auth comes back from: the id of the route
 * `/callback/<id>`, which receives the user back from Google or GitHub.
 *
 * @param context - The context of the route, or `null` outside a request.
 * @returns The id of the service, or `undefined` outside the callback route.
 * @example
 * getCallbackProvider({ path: '/callback/:id', params: { id: 'github' } }); // 'github'
 * getCallbackProvider({ path: '/sign-in/social', params: {} }); // undefined
 */
export const getCallbackProvider = (context: RouteContext | null | undefined) => {
  const isCallback = CALLBACK_PATH_PATTERN.test(context?.path ?? '');
  const params = context?.params;
  const id = typeof params === 'object' && params !== null && 'id' in params ? params.id : null;

  return isCallback && typeof id === 'string' && id !== '' ? id : undefined;
};

/**
 * Tells whether a path of the site belongs to Better Auth, under {@link AUTH_BASE_PATH}.
 *
 * @param pathname - The path of the request.
 * @returns Whether Better Auth answers it.
 * @example
 * isAuthPath('/api/auth/get-session'); // true
 * isAuthPath('/api/authors'); // false
 */
export const isAuthPath = (pathname: string) =>
  pathname === AUTH_BASE_PATH || pathname.startsWith(`${AUTH_BASE_PATH}/`);
