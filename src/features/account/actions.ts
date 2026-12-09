import { createAction } from '@reduxjs/toolkit';

/** Signs out, from the account menu or « Mon compte »: a listener of the store asks the Worker. */
export const signOutRequested = createAction('account/signOutRequested');

/**
 * Tells that a part of the account failed to load, offline or after a deploy, such as the sign-in
 * dialog or the account menu: a listener of the store closes the dialog and says so with a toast
 * that offers to reload the page. The browser keeps the failure of a module until the page reloads.
 */
export const reportAccountUnavailable = createAction('account/reportUnavailable');

/**
 * Deletes the account, once « SUPPRIMER » is typed and « Supprimer définitivement » pressed: a
 * listener of the store asks the Worker, then leaves for the calculator.
 */
export const accountDeletionRequested = createAction('account/deletionRequested');

/**
 * Changes the first name shown in the shared sessions, typed in « Mon compte »: a listener of the
 * store sends it to the Worker, and keeps it once the Worker did.
 */
export const displayNameSubmitted = createAction<string>('account/displayNameSubmitted');

/**
 * Turns the sync of the settings on or off (« Synchroniser aussi les réglages » in « Mon compte »):
 * the sync of the settings, which a signed-in user loads, sends the settings of this browser to the
 * account, or clears them on the server.
 */
export const settingsSyncToggled = createAction<boolean>('account/settingsSyncToggled');
