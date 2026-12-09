import type { PayloadAction } from '@reduxjs/toolkit';

import { createPlainSlice, mergeState } from '../../utils/createPlainSlice';
import { accountDeletionRequested } from './actions';
import type { AccountStatus, AccountUser, SocialProvider } from './types';

/** State of the sign-in dialog. */
export interface SignInState {
  /** Whether the dialog is open. */
  isOpen: boolean;
  /** The service whose sign-in failed, for the refusal banner, or `null`. */
  failedProvider: SocialProvider | null;
  /** The service whose sign-in is starting, whose button waits, or `null`. */
  pendingProvider: SocialProvider | null;
  /**
   * Whether a successful sign-in leads to « Mon compte » rather than back to the screen of origin:
   * the dialog of a visitor who opened `/compte` (#260).
   */
  returnsToAccount: boolean;
}

/** State of the account slice. */
export interface AccountSliceState {
  /** Whether the app knows the user signed in. */
  status: AccountStatus;
  /** The signed-in user, or `null`. */
  user: AccountUser | null;
  /** The sign-in dialog. */
  signIn: SignInState;
  /** Whether the Worker is deleting the account, which keeps « Supprimer définitivement » waiting. */
  isDeletionPending: boolean;
}

/** Part of the root state that the selectors of this slice read. */
interface AccountRootState {
  /** State of this slice, under the key the store gives it. */
  account: AccountSliceState;
}

/** Payload of {@link signInOpened}, which may be left out. */
interface SignInOpenedPayload {
  /** The service whose sign-in failed, for the refusal banner. @default null */
  failedProvider?: SocialProvider | null;
  /** Whether a successful sign-in leads to « Mon compte » (#260). @default false */
  returnsToAccount?: boolean;
}

/**
 * The sign-in dialog closed, with no failure and nothing pending, a later sign-in leading back to
 * its screen of origin.
 */
const CLOSED_SIGN_IN: Readonly<SignInState> = Object.freeze({
  isOpen: false,
  failedProvider: null,
  pendingProvider: null,
  returnsToAccount: false
});

/**
 * Creates the state of the account slice: signed out, every part of it closed.
 * The closed dialog is the shared constant, which no reducer changes in place, so that closing a
 * dialog already closed gives back the same state.
 *
 * @returns A new state.
 */
export const createAccountState = (): AccountSliceState => ({
  status: 'signedOut',
  user: null,
  signIn: CLOSED_SIGN_IN,
  isDeletionPending: false
});

/**
 * Leaves the account: the state of a visitor, after a sign-out or a deletion.
 *
 * @param state - The state of the slice.
 * @returns The same state when it is already that of a visitor, a new state otherwise.
 */
const leaveAccount = (state: Readonly<AccountSliceState>) =>
  mergeState({ state, changes: { status: 'signedOut', user: null, isDeletionPending: false } });

/**
 * Redux slice of the account (decision 0017): whether the user is signed in and who, and the
 * sign-in dialog. The listeners of `listeners.ts` talk to the Worker, keep the flag of
 * the sign-in and navigate; this slice only records what happened. Its reducers return the next
 * state, without Immer (decision 0027).
 */
export const accountSlice = createPlainSlice({
  name: 'account',
  initialState: createAccountState(),
  reducers: {
    /** The flag of a sign-in is set: the app asks the Worker for the session. */
    sessionCheckStarted: state => mergeState({ state, changes: { status: 'checking' } }),
    /** The Worker gave the session: the user, or `null` when it ended. */
    sessionChecked: (state, action: PayloadAction<AccountUser | null>) =>
      mergeState({
        state,
        changes: {
          user: action.payload,
          status: action.payload === null ? 'signedOut' : 'signedIn'
        }
      }),
    /** The Worker could not be asked, offline or failing: the app shows « Se connecter ». */
    sessionCheckFailed: state => mergeState({ state, changes: { status: 'signedOut' } }),
    /**
     * Opens the sign-in dialog, with the refusal banner of a failed sign-in, if any, and whether a
     * successful sign-in leads to « Mon compte ».
     */
    signInOpened: (state, { payload }: PayloadAction<SignInOpenedPayload | undefined>) => ({
      ...state,
      signIn: {
        isOpen: true,
        failedProvider: payload?.failedProvider ?? null,
        pendingProvider: null,
        returnsToAccount: payload?.returnsToAccount ?? false
      }
    }),
    /** Closes the sign-in dialog: a later sign-in leads back to its screen of origin. */
    signInClosed: state => mergeState({ state, changes: { signIn: CLOSED_SIGN_IN } }),
    /** A button of the sign-in dialog was pressed: the app leaves for the service. */
    signInRequested: (state, action: PayloadAction<SocialProvider>) => ({
      ...state,
      signIn: { ...state.signIn, failedProvider: null, pendingProvider: action.payload }
    }),
    /**
     * The sign-in could not start, or the service refused it: the next one leads where this one
     * would have.
     */
    signInFailed: (state, action: PayloadAction<SocialProvider>) => ({
      ...state,
      signIn: {
        ...state.signIn,
        isOpen: true,
        failedProvider: action.payload,
        pendingProvider: null
      }
    }),
    /** The Worker ended the session. */
    signedOut: leaveAccount,
    /** The Worker deleted the account. */
    accountDeleted: leaveAccount,
    /** The Worker refused or could not receive the deletion: the account stays. */
    accountDeletionFailed: state => mergeState({ state, changes: { isDeletionPending: false } }),
    /** The Worker kept the new first name; without a user, nothing changes. */
    displayNameChanged: (state, action: PayloadAction<string>) => {
      if (state.user === null) {
        return state;
      }

      return { ...state, user: { ...state.user, displayName: action.payload } };
    },
    /**
     * The settings of the account changed: their JSON text once their sync is on, `null` once it
     * is off. Without a user, nothing changes.
     */
    accountSettingsChanged: (state, action: PayloadAction<string | null>) => {
      if (state.user === null) {
        return state;
      }

      return { ...state, user: { ...state.user, settings: action.payload ?? undefined } };
    }
  },
  extraReducers: builder => {
    builder.addCase({
      actionCreator: accountDeletionRequested,
      reducer: state => mergeState({ state, changes: { isDeletionPending: true } })
    });
  }
});

export const {
  accountDeleted,
  accountDeletionFailed,
  accountSettingsChanged,
  displayNameChanged,
  sessionCheckFailed,
  sessionCheckStarted,
  sessionChecked,
  signInClosed,
  signInFailed,
  signInOpened,
  signInRequested,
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
 * @returns Whether it is open, the service that failed, the one that is starting, and whether a
 * successful sign-in leads to « Mon compte ».
 */
export const selectSignIn = (state: AccountRootState) => state.account.signIn;

/**
 * Selects whether the Worker is deleting the account.
 *
 * @param state - Root state of the store.
 * @returns Whether the deletion waits for the Worker.
 */
export const selectIsDeletionPending = (state: AccountRootState) => state.account.isDeletionPending;

/** Reducer of the account slice, which the store holds under the `account` key. */
export default accountSlice.reducer;
