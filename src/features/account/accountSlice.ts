import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AccountStatus, AccountUser, SocialProvider } from './types';

/** State of the sign-in dialog. */
export interface SignInState {
  /** Whether the dialog is open. */
  isOpen: boolean;
  /** The service whose sign-in failed, for the refusal banner, or `null`. */
  failedProvider: SocialProvider | null;
  /** The service whose sign-in is starting, whose button waits, or `null`. */
  pendingProvider: SocialProvider | null;
}

/** State of the account slice. */
export interface AccountSliceState {
  /** Whether the app knows the user signed in. */
  status: AccountStatus;
  /** The signed-in user, or `null`. */
  user: AccountUser | null;
  /** The sign-in dialog. */
  signIn: SignInState;
  /** Whether the account menu of the avatar is open. */
  isMenuOpen: boolean;
}

/** Part of the root state that the selectors of this slice read. */
interface AccountRootState {
  /** State of this slice, under the key the store gives it. */
  account: AccountSliceState;
}

/** Payload of {@link signInOpened}. */
interface SignInOpenedPayload {
  /** The service whose sign-in failed, for the refusal banner. @default null */
  failedProvider?: SocialProvider | null;
}

/** The sign-in dialog closed, with no failure and nothing pending. */
const CLOSED_SIGN_IN: SignInState = { isOpen: false, failedProvider: null, pendingProvider: null };

/**
 * Creates the state of the account slice: signed out, every part of it closed.
 *
 * @returns A new state.
 */
export const createAccountState = (): AccountSliceState => ({
  status: 'signedOut',
  user: null,
  signIn: { ...CLOSED_SIGN_IN },
  isMenuOpen: false
});

/** Leaves the account: the state of a visitor, after a sign-out or a deletion. */
const leaveAccount = (state: AccountSliceState) => {
  state.status = 'signedOut';
  state.user = null;
  state.isMenuOpen = false;
};

/**
 * Redux slice of the account (decision 0017): whether the user is signed in and who, the sign-in
 * dialog and the account menu. The listeners of `listeners.ts` talk to the Worker, keep the flag of
 * the sign-in and navigate; this slice only records what happened.
 */
export const accountSlice = createSlice({
  name: 'account',
  initialState: createAccountState,
  reducers: {
    /** The flag of a sign-in is set: the app asks the Worker for the session. */
    sessionCheckStarted: state => {
      state.status = 'checking';
    },
    /** The Worker gave the session: the user, or `null` when it ended. */
    sessionChecked: (state, action: PayloadAction<AccountUser | null>) => {
      state.user = action.payload;
      state.status = action.payload === null ? 'signedOut' : 'signedIn';
    },
    /** The Worker could not be asked, offline or failing: the app shows « Se connecter ». */
    sessionCheckFailed: state => {
      state.status = 'signedOut';
    },
    /** Opens the sign-in dialog, with the refusal banner of a failed sign-in, if any. */
    signInOpened: {
      reducer: (state, action: PayloadAction<SocialProvider | null>) => {
        state.signIn = { isOpen: true, failedProvider: action.payload, pendingProvider: null };
      },
      prepare: ({ failedProvider = null }: SignInOpenedPayload = {}) => ({
        payload: failedProvider
      })
    },
    /** Closes the sign-in dialog. */
    signInClosed: state => {
      state.signIn = { ...CLOSED_SIGN_IN };
    },
    /** A button of the sign-in dialog was pressed: the app leaves for the service. */
    signInRequested: (state, action: PayloadAction<SocialProvider>) => {
      state.signIn.failedProvider = null;
      state.signIn.pendingProvider = action.payload;
    },
    /** The sign-in could not start, or the service refused it. */
    signInFailed: (state, action: PayloadAction<SocialProvider>) => {
      state.signIn = { isOpen: true, failedProvider: action.payload, pendingProvider: null };
    },
    /** Opens the account menu, or closes it. */
    accountMenuToggled: state => {
      state.isMenuOpen = !state.isMenuOpen;
    },
    /** Closes the account menu. */
    accountMenuClosed: state => {
      state.isMenuOpen = false;
    },
    /** « Se déconnecter » was chosen: a listener asks the Worker. */
    signOutRequested: state => {
      state.isMenuOpen = false;
    },
    /** The Worker ended the session. */
    signedOut: leaveAccount,
    /** The Worker deleted the account. */
    accountDeleted: leaveAccount,
    /** The Worker kept the new first name. */
    displayNameChanged: (state, action: PayloadAction<string>) => {
      if (state.user) {
        state.user.displayName = action.payload;
      }
    }
  }
});

export const {
  accountDeleted,
  accountMenuClosed,
  accountMenuToggled,
  displayNameChanged,
  sessionCheckFailed,
  sessionCheckStarted,
  sessionChecked,
  signInClosed,
  signInFailed,
  signInOpened,
  signInRequested,
  signOutRequested,
  signedOut
} = accountSlice.actions;

/**
 * Selects whether the app knows the user signed in.
 *
 * @param state - Root state of the store.
 * @returns The status of the account.
 */
export const selectAccountStatus = (state: AccountRootState) => state.account.status;

/**
 * Selects the signed-in user.
 *
 * @param state - Root state of the store.
 * @returns The user, or `null` while signed out or checking.
 */
export const selectAccountUser = (state: AccountRootState) => state.account.user;

/**
 * Selects the state of the sign-in dialog.
 *
 * @param state - Root state of the store.
 * @returns Whether it is open, the service that failed and the one that is starting.
 */
export const selectSignIn = (state: AccountRootState) => state.account.signIn;

/**
 * Selects whether the account menu is open.
 *
 * @param state - Root state of the store.
 * @returns Whether the menu is open.
 */
export const selectIsAccountMenuOpen = (state: AccountRootState) => state.account.isMenuOpen;

/** Reducer of the account slice, which the store holds under the `account` key. */
export default accountSlice.reducer;
