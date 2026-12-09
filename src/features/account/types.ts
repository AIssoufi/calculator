/** A sign-in service that the sign-in dialog offers (decision 0017, Q11 of `REPONSES.md`). */
export type SocialProvider = 'google' | 'github';

/** The signed-in user, as the session of the Worker gives it. */
export interface AccountUser {
  /** The full name that Google or GitHub gave, such as « Adam Issoufi ». */
  name: string;
  /** The e-mail address of the account. */
  email: string;
  /** The first name shown in the shared sessions, which « Mon compte » changes. */
  displayName: string;
  /** The service the session was opened with, or `null` when the session does not say. */
  provider: SocialProvider | null;
  /**
   * The settings the account keeps, as the JSON text of the Worker, which only a sync of the
   * settings that is on gives; none while it is off.
   */
  settings?: string;
}

// The settings live next to their parser, which the Worker imports without the DOM of this file.
export type { AccountSettings } from './utils/settings';

/**
 * Whether the app knows the user signed in: `signedOut` without the local flag or once the Worker
 * said so, `checking` while it asks the Worker, `signedIn` once it answered with a user.
 */
export type AccountStatus = 'signedOut' | 'checking' | 'signedIn';

/**
 * The storage of the browser that keeps the flag of a sign-in, as `localStorage`; the stores of the
 * tests may have no `removeItem`, the flag is then cleared by writing an empty value.
 */
export type AccountStorage = Pick<Storage, 'getItem' | 'setItem'> &
  Partial<Pick<Storage, 'removeItem'>>;

/** The item of the account menu that takes the focus as it opens. */
export type MenuFocus = 'first' | 'last';
