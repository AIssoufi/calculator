import { createAction } from '@reduxjs/toolkit';

import type { ReusedEntry } from './types';

/**
 * Copies the result of a row of the history, as a spreadsheet reads it back, such as `1250,75`
 * (Q45, `formatCopiedNumber`). A listener of the store writes it to the clipboard, during the press
 * that asked for it, and shows the toast « Copié », or « Copie impossible » when the browser
 * refuses.
 */
export const copyHistoryResult = createAction<string>('history/copyResult');

/**
 * Reuses the result of a row of the history (`HistoryItem` guideline): a listener of the store puts
 * it back on the screen as a new number, with an empty expression (M4), and closes the sheet, so
 * that the screen shows; the Envol effect flies from the row to the result.
 */
export const reuseHistoryEntry = createAction<ReusedEntry>('history/reuseEntry');
