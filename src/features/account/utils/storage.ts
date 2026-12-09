import { SIGNED_IN_FLAG_KEY, SIGNED_IN_FLAG_VALUE } from '../constants';
import type { AccountStorage } from '../types';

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
