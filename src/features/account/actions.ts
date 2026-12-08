import { createAction } from '@reduxjs/toolkit';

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
