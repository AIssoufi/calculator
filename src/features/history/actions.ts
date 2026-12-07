import { createAction } from '@reduxjs/toolkit';

/**
 * Copies the result of a row of the history, as the row shows it, such as `1 250,75`. A listener
 * of the store writes it to the clipboard, during the press that asked for it, and shows the toast
 * « Copié », or « Copie impossible » when the browser refuses.
 */
export const copyHistoryResult = createAction<string>('history/copyResult');
