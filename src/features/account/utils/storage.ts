import { getLocalStorage } from '../../history/utils/storage';
import { SIGNED_IN_FLAG_KEY, SIGNED_IN_FLAG_VALUE } from '../constants';
import type { AccountStorage } from '../types';

/**
 * Tells whether a sign-in can succeed in this browser: only where it gives a local storage, which
 * keeps the flag of the sign-in. A browser that refuses the storage of sites throws as its
 * `localStorage` is read, and a sign-in there would always come back as a visitor: the app offers
 * none (#323).
 *
 * @param scope - Where to read `localStorage`. Defaults to the global scope.
 * @returns Whether the browser gives a local storage.
 * @example
 * canSignIn(); // false where the user blocks the storage of sites
 */
export const canSignIn = (scope?: Parameters<typeof getLocalStorage>[0]): boolean =>
  getLocalStorage(scope) !== null;

/**
 * Tells whether the flag of a sign-in is set on this device: only then does the app ask the Worker
 * for the session (R12 of `REPONSES.md`).
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 * @returns Whether the flag is set; `false` without a storage or when it cannot be read.
 * @example
 * readSignedInFlag(localStorage); // false for a visitor who never signed in
 */
export const readSignedInFlag = (storage: AccountStorage | null) => {
  try {
    return storage?.getItem(SIGNED_IN_FLAG_KEY) === SIGNED_IN_FLAG_VALUE;
  } catch {
    return false;
  }
};

/**
 * Sets the flag of a sign-in, just before the app leaves for Google or GitHub, so that the page it
 * comes back to asks for the session. A storage that refuses the write leaves the app signed out.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 */
export const writeSignedInFlag = (storage: AccountStorage | null) => {
  try {
    storage?.setItem(SIGNED_IN_FLAG_KEY, SIGNED_IN_FLAG_VALUE);
  } catch {
    // A full or refused storage: the app will not ask for the session, as for a visitor.
  }
};

/**
 * Takes the flag of a sign-in away, after a sign-out, a deletion, a refused sign-in, or a session
 * that the Worker no longer knows.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 */
export const clearSignedInFlag = (storage: AccountStorage | null) => {
  try {
    if (storage?.removeItem) {
      storage.removeItem(SIGNED_IN_FLAG_KEY);
    } else {
      storage?.setItem(SIGNED_IN_FLAG_KEY, '');
    }
  } catch {
    // A refused storage keeps nothing to take away.
  }
};
