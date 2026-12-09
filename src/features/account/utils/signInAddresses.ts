import { ACCOUNT_PATH, SIGN_IN_FAILURE_PARAM } from '../constants';
import type { SocialProvider } from '../types';
import { readSignInReturn, toLocalAddress } from './signInReturn';

/**
 * The addresses that the client of the Worker gives at the start of a sign-in, apart from
 * `signInReturn.ts`, which the main script reads as the page opens: this file loads with the client
 * of the Worker only.
 */

/** Parameters of {@link buildSignInAddresses}. */
export interface BuildSignInAddressesParams {
  /** The service of the button pressed. */
  provider: SocialProvider;
  /** The address of the screen the sign-in starts from, as `location.href`. */
  href: string;
  /**
   * Whether the sign-in leads to « Mon compte » rather than back to the screen of origin, as for a
   * visitor who opened `/compte` (#260). @default false
   */
  returnsToAccount?: boolean;
}

/**
 * Builds the addresses that the Worker sends the user back to after a sign-in: the screen of
 * origin, a shared calculation or an invitation included (I30 of `REPONSES.md`), or « Mon compte »
 * for a visitor who opened it (#260), and the same address with the service that refused, for the
 * refusal banner of the sign-in dialog.
 *
 * @param params - The service, the address of the screen of origin, and whether the sign-in leads
 * to « Mon compte ».
 * @returns The two addresses, relative to the site, as Better Auth accepts them.
 * @example
 * buildSignInAddresses({ provider: 'github', href: 'https://calculator.issoufi.fr/?c=abc' });
 * // { callbackURL: '/?c=abc', errorCallbackURL: '/?c=abc&connexion=github' }
 * buildSignInAddresses({
 *   provider: 'github',
 *   href: 'https://calculator.issoufi.fr/',
 *   returnsToAccount: true
 * });
 * // { callbackURL: '/compte', errorCallbackURL: '/compte?connexion=github' }
 */
export const buildSignInAddresses = ({
  provider,
  href,
  returnsToAccount = false
}: BuildSignInAddressesParams) => {
  const origin = returnsToAccount
    ? ACCOUNT_PATH
    : (readSignInReturn(href).cleanedAddress ?? toLocalAddress(new URL(href)));
  const failureUrl = new URL(origin, href);

  failureUrl.hash = '';
  failureUrl.searchParams.set(SIGN_IN_FAILURE_PARAM, provider);

  return { callbackURL: origin, errorCallbackURL: toLocalAddress(failureUrl) };
};
