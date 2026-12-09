import type { TypedStartListening } from '@reduxjs/toolkit';

import { reloadPage } from '../history/actions';
import { RELOAD_LABEL } from '../history/constants';
import { showToast, type ToastSliceState } from '../toast/toastSlice';
import {
  accountDeletionRequested,
  displayNameSubmitted,
  reportAccountUnavailable,
  signOutRequested
} from './actions';
import {
  accountDeleted,
  accountDeletionFailed,
  type AccountSliceState,
  displayNameChanged,
  selectSignIn,
  sessionCheckFailed,
  sessionCheckStarted,
  sessionChecked,
  signInClosed,
  signInFailed,
  signInRequested,
  signedOut
} from './accountSlice';
import {
  ACCOUNT_FAILURE_TOASTS,
  ACCOUNT_PATH,
  ACCOUNT_UNAVAILABLE_TOAST,
  DISPLAY_NAME_SAVED_TOAST,
  HOME_PATH
} from './constants';
import type { AccountStorage } from './types';
import { clearSignedInFlag, writeSignedInFlag } from './utils/storage';

/** The client of the Worker, `api.ts`, which the listeners load on demand. */
export type AccountApi = typeof import('./api');

/** Part of the root state that the listeners of the account read. */
export interface AccountListenerState {
  /** State of the account slice. */
  account: AccountSliceState;
  /** State of the toast slice. */
  toast: ToastSliceState;
}

/** The page the listeners run in: its address, and how to leave it. */
export interface AccountPage {
  /** The address of the page, as `location.href`. */
  readonly href: string;
  /** The path of the page, as `location.pathname`. */
  readonly pathname: string;
  /** Opens another address, as `location.assign`. */
  assign: (address: string) => void;
}

/** Parameters of {@link addAccountListeners}. */
export interface AddAccountListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: TypedStartListening<AccountListenerState>;
  /** The local storage that keeps the flag of the sign-in, or `null`. */
  storage: AccountStorage | null;
  /** Loads the client of the Worker. @default `import('./api')` */
  loadApi?: () => Promise<AccountApi>;
  /** The page, `window.location` in the app. */
  page: AccountPage;
}

/** Loads the client of the Worker in its own chunk, the first time an account is used. */
const loadAccountApi = () => import('./api');

/**
 * Adds the listeners of the account to the store (decision 0017). Each one loads the client of the
 * Worker on demand, so that a visitor who never signed in loads and sends nothing (R12):
 * - the check of the session, once the flag of a sign-in is set, which takes the flag away when
 *   the session ended;
 * - the sign-in, which sets the flag and opens the page of the service, or shows the refusal
 *   banner when the Worker cannot start it; the service then leads back to the screen of origin,
 *   or to « Mon compte » for a visitor who opened it (#260);
 * - the sign-out and the deletion, which take the flag away, and leave « Mon compte » for the
 *   calculator;
 * - the first name of the sessions, kept by the Worker, which a toast confirms;
 * - a part of the account that fails to load, which closes the sign-in dialog and offers to reload.
 * A failure of the Worker shows a toast, and leaves the account as it was.
 *
 * @returns A function that removes the listeners.
 */
export const addAccountListeners = ({
  startListening,
  storage,
  loadApi = loadAccountApi,
  page
}: AddAccountListenersParams): (() => void) => {
  const removeSessionCheck = startListening({
    actionCreator: sessionCheckStarted,
    effect: async (_action, listenerApi) => {
      try {
        const { requestSession } = await loadApi();
        const user = await requestSession();

        if (user === null) {
          clearSignedInFlag(storage);
        }

        listenerApi.dispatch(sessionChecked(user));
      } catch {
        listenerApi.dispatch(sessionCheckFailed());
      }
    }
  });

  const removeSignIn = startListening({
    actionCreator: signInRequested,
    effect: async ({ payload: provider }, listenerApi) => {
      try {
        const { returnsToAccount } = selectSignIn(listenerApi.getState());
        const { requestSignIn } = await loadApi();
        const address = await requestSignIn({ provider, href: page.href, returnsToAccount });

        writeSignedInFlag(storage);
        page.assign(address);
      } catch {
        listenerApi.dispatch(signInFailed(provider));
      }
    }
  });

  const removeSignOut = startListening({
    actionCreator: signOutRequested,
    effect: async (_action, listenerApi) => {
      try {
        const { requestSignOut } = await loadApi();

        await requestSignOut();
      } catch {
        listenerApi.dispatch(showToast({ message: ACCOUNT_FAILURE_TOASTS.signOut, tone: 'error' }));

        return;
      }

      clearSignedInFlag(storage);
      listenerApi.dispatch(signedOut());

      if (page.pathname === ACCOUNT_PATH) {
        page.assign(HOME_PATH);
      }
    }
  });

  const removeDeletion = startListening({
    actionCreator: accountDeletionRequested,
    effect: async (_action, listenerApi) => {
      try {
        const { requestAccountDeletion } = await loadApi();

        await requestAccountDeletion();
      } catch {
        listenerApi.dispatch(accountDeletionFailed());
        listenerApi.dispatch(
          showToast({ message: ACCOUNT_FAILURE_TOASTS.deletion, tone: 'error' })
        );

        return;
      }

      clearSignedInFlag(storage);
      listenerApi.dispatch(accountDeleted());
      page.assign(HOME_PATH);
    }
  });

  const removeDisplayName = startListening({
    actionCreator: displayNameSubmitted,
    effect: async ({ payload: displayName }, listenerApi) => {
      try {
        const { requestDisplayNameChange } = await loadApi();

        await requestDisplayNameChange({ displayName });
        listenerApi.dispatch(displayNameChanged(displayName));
        listenerApi.dispatch(showToast({ message: DISPLAY_NAME_SAVED_TOAST }));
      } catch {
        listenerApi.dispatch(
          showToast({ message: ACCOUNT_FAILURE_TOASTS.displayName, tone: 'error' })
        );
      }
    }
  });

  const removeUnavailable = startListening({
    actionCreator: reportAccountUnavailable,
    effect: (_action, listenerApi) => {
      listenerApi.dispatch(signInClosed());
      listenerApi.dispatch(
        showToast({
          message: ACCOUNT_UNAVAILABLE_TOAST,
          tone: 'error',
          action: { label: RELOAD_LABEL, dispatched: reloadPage() }
        })
      );
    }
  });

  return () => {
    removeUnavailable();
    removeSessionCheck();
    removeSignIn();
    removeSignOut();
    removeDeletion();
    removeDisplayName();
  };
};
