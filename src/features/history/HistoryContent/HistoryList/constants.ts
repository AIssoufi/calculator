import type { HistoryEntry } from '../../types';

/** Class of the button of a row, which selects it. */
export const ROW_SUMMARY_CLASS = 'history-row__summary';

/** Rows of the history, whose buttons take the focus after a deletion. */
export const ROW_SELECTOR = '.history-row';

/** Rows of the history, found by the identifier of their calculation in `data-entry-id`. */
export const ENTRY_ROW_SELECTOR = '[data-entry-id]';

/** Actions of a row, which show while it is selected, on hover and on a focus of the keyboard. */
export const ROW_ACTIONS_SELECTOR = '.e-hist-item__actions';

/** Button « Épingler » of a row, which keeps the focus once the row moves to its group. */
export const PIN_BUTTON_SELECTOR = '.history-row__pin';

/** Calculations of a list given none, shared so that a list without entries keeps its groups. */
export const NO_ENTRIES: readonly HistoryEntry[] = Object.freeze([]);

/** The history around the list, panel or sheet, which holds the search field. */
export const HISTORY_SELECTOR = '.history';

/** Search field of the history, which takes the focus once no row is left. */
export const SEARCH_FIELD_SELECTOR = 'input[type="search"]';

/** Text of a history without calculation. */
export const EMPTY_HISTORY_TEXT = "Aucun calcul pour l'instant";

/** Text of a search that finds nothing, before and after the text searched. */
export const NO_MATCH_TEXT = Object.freeze({
  before: 'Aucun calcul ne correspond à « ',
  after: ' »'
});
