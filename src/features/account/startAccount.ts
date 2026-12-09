import type { Dispatch } from '@reduxjs/toolkit';

import { sessionCheckStarted, signInOpened } from './accountSlice';
import { ACCOUNT_PATH, HOME_PATH } from './constants';
import type { AccountStorage } from './types';
import { readSignInReturn } from './utils/signInReturn';
import { clearSignedInFlag, readSignedInFlag } from './utils/storage';

/** Parameters of {@link startAccount}. */
export interface StartAccountParams {
  /** `dispatch` of the store. */
  dispatch: Dispatch;
  /** The local storage that keeps the flag of the sign-in, or `null`. */
  storage: AccountStorage | null;
  /** The address of the page, as `location.href`. */
  href: string;
  /** Puts an address in place of the current one, without a reload, as `history.replaceState`. */
  replaceAddress: (address: string) => void;
}

/**
 * Starts the account as the page opens (decision 0015, R12 of `REPONSES.md`):
 * - a sign-in refused or cancelled by the service, back on its screen of origin, takes the flag
 *   away and opens the sign-in dialog with its refusal banner. One that came back to « Mon
 *   compte », `/compte?connexion=<service>` as the app asks for it, is that of a visitor who opened
 *   it: the calculator takes its place, at `/`, and the next sign-in still leads to « Mon compte »
 *   (#260);
 * - otherwise, with the flag of a sign-in, the app asks the Worker for the session;
 * - without it, the app sends nothing: a visitor who never signed in makes no request to `/api/*`.
 * The parameters of a sign-in leave the address at once, so that a reload does not show the banner
 * again.
 *
 * @param params - The store, the storage and the address of the page.
 */
export const startAccount = ({ dispatch, storage, href, replaceAddress }: StartAccountParams) => {
  const { failedProvider, cleanedAddress } = readSignInReturn(href);
  const returnsToAccount = failedProvider !== null && cleanedAddress === ACCOUNT_PATH;

  if (cleanedAddress !== null) {
    replaceAddress(returnsToAccount ? HOME_PATH : cleanedAddress);
  }

  if (failedProvider !== null) {
    clearSignedInFlag(storage);
    dispatch(signInOpened({ failedProvider, returnsToAccount }));

    return;
  }

  if (readSignedInFlag(storage)) {
    dispatch(sessionCheckStarted());
  }
};
