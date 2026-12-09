import type { HistoryEntry } from '../../types';

/** Class of the button of a row, which selects it. */
export const ROW_SUMMARY_CLASS = 'history-row__summary';

/** Rows of the history, whose buttons take the focus after a deletion. */
export const ROW_SELECTOR = '.history-row';

/** Actions of a row, which show while it is selected and on a focus of the keyboard (Q49). */
export const ROW_ACTIONS_SELECTOR = '.e-hist-item__actions';

/** Button « Épingler » of a row, which keeps the focus once the row moves to its group. */
export const PIN_BUTTON_SELECTOR = '.history-row__pin';

/** Calculations of a list given none, shared so that a list without entries keeps its groups. */
export const NO_ENTRIES: readonly HistoryEntry[] = Object.freeze([]);

/** No calculation waits for the server, the default of a list. */
export const NO_PENDING_IDS: ReadonlySet<string> = new Set();

/** The history around the list, panel or sheet, which holds the search field. */
export const HISTORY_SELECTOR = '.history';

/** Search field of the history, which takes the focus once no row is left. */
export const SEARCH_FIELD_SELECTOR = 'input[type="search"]';

/**
 * Where the focus goes once no row is left: the search field, or the heading of a history that has
 * none and takes the focus, such as « Historique de la session ».
 */
export const FOCUS_FALLBACK_SELECTOR = `${SEARCH_FIELD_SELECTOR}, .history__title[tabindex="-1"]`;

/** Identifier of the one group of a list that does not group its calculations by day. */
export const ONE_GROUP_ID = 'all';

/** Text of a history without calculation. */
export const EMPTY_HISTORY_TEXT = "Aucun calcul pour l'instant";

/** Text of a search that finds nothing, before and after the text searched. */
export const NO_MATCH_TEXT = Object.freeze({
  before: 'Aucun calcul ne correspond à « ',
  after: ' »'
});
