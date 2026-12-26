import type { AccountTexts } from './texts';

/** Texts of the account in English. */
export const ENGLISH_ACCOUNT_TEXTS: Readonly<AccountTexts> = Object.freeze({
  signIn: 'Sign in',
  signOutFailedToast: 'Sign-out failed',
  deletionFailedToast: 'Deletion failed',
  displayNameFailedToast: 'First name not saved',
  displayNameSavedToast: 'First name saved',
  unavailableToast: 'Account unavailable'
});
