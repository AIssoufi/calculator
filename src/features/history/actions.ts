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

/**
 * Tells that the content of the history or the sheet failed to load, offline or after a deploy: a
 * listener of the store shows « Historique indisponible · Recharger » (answer to Q48). The browser
 * keeps the failure of a module until the page reloads, so every later opening fails too.
 */
export const reportHistoryUnavailable = createAction('history/reportUnavailable');

/** Reloads the page, from « Recharger » of the toast « Historique indisponible ». */
export const reloadPage = createAction('history/reloadPage');
