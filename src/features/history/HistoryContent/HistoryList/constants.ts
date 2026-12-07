/** Class of the button of a row, which selects it. */
export const ROW_SUMMARY_CLASS = 'history-row__summary';

/** Rows of the history, whose buttons take the focus after a deletion. */
export const ROW_SELECTOR = '.history-row';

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
