import { SIGN_IN_ERROR_PARAM, SIGN_IN_FAILURE_PARAM, SOCIAL_PROVIDERS } from '../constants';
import type { SocialProvider } from '../types';

/** What the address of a page tells of a sign-in that came back to it. */
export interface SignInReturn {
  /** The service that refused or cancelled the sign-in, or `null` when none did. */
  failedProvider: SocialProvider | null;
  /**
   * The address without the parameters of the sign-in, path, query and hash, to put in place of
   * the current one; `null` when it holds none.
   */
  cleanedAddress: string | null;
}

/** Parameters of {@link buildSignInAddresses}. */
export interface BuildSignInAddressesParams {
  /** The service of the button pressed. */
  provider: SocialProvider;
  /** The address of the screen the sign-in starts from, as `location.href`. */
  href: string;
}

/** Tells whether a value names a service of the sign-in dialog. */
const isSocialProvider = (value: string | null): value is SocialProvider =>
  SOCIAL_PROVIDERS.some(provider => provider === value);

/** The path, query and hash of an address, which the Worker sends the user back to. */
const toLocalAddress = (url: URL) => `${url.pathname}${url.search}${url.hash}`;

/**
 * Reads the address of a page for a sign-in that came back to it: the Worker sends a refused or
 * cancelled sign-in back to the screen of origin with `connexion=<service>`, to which Better Auth
 * adds `error=<reason>` (I30 of `REPONSES.md`).
 *
 * @param href - The address of the page, as `location.href`.
 * @returns The service that refused, if any, and the address without these parameters.
 * @example
 * readSignInReturn('https://calculator.issoufi.fr/?connexion=github&error=access_denied');
 * // { failedProvider: 'github', cleanedAddress: '/' }
 */
export const readSignInReturn = (href: string): SignInReturn => {
  let url: URL;

  try {
    url = new URL(href);
  } catch {
    return { failedProvider: null, cleanedAddress: null };
  }

  const failure = url.searchParams.get(SIGN_IN_FAILURE_PARAM);
  const hasSignInParams = failure !== null || url.searchParams.has(SIGN_IN_ERROR_PARAM);

  if (!hasSignInParams) {
    return { failedProvider: null, cleanedAddress: null };
  }

  url.searchParams.delete(SIGN_IN_FAILURE_PARAM);
  url.searchParams.delete(SIGN_IN_ERROR_PARAM);

  return {
    failedProvider: isSocialProvider(failure) ? failure : null,
    cleanedAddress: toLocalAddress(url)
  };
};

/**
 * Builds the addresses that the Worker sends the user back to after a sign-in: the screen of
 * origin, a shared calculation or « Mon compte » included (I30 of `REPONSES.md`), and the same
 * screen with the service that refused, for the refusal banner of the sign-in dialog.
 *
 * @param params - The service, and the address of the screen of origin.
 * @returns The two addresses, relative to the site, as Better Auth accepts them.
 * @example
 * buildSignInAddresses({ provider: 'github', href: 'https://calculator.issoufi.fr/?c=abc' });
 * // { callbackURL: '/?c=abc', errorCallbackURL: '/?c=abc&connexion=github' }
 */
export const buildSignInAddresses = ({ provider, href }: BuildSignInAddressesParams) => {
  const origin = readSignInReturn(href).cleanedAddress ?? toLocalAddress(new URL(href));
  const failureUrl = new URL(origin, href);

  failureUrl.hash = '';
  failureUrl.searchParams.set(SIGN_IN_FAILURE_PARAM, provider);

  return { callbackURL: origin, errorCallbackURL: toLocalAddress(failureUrl) };
};
