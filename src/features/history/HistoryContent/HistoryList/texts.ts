import type { TextsByLanguage } from '../../../language/language';

/** Texts of the list of the history. */
export interface HistoryListTexts {
  /** Text of a history without calculation. */
  empty: string;
  /** Writes the text of a search that finds nothing, quoting the text searched. */
  formatNoMatch: (query: string) => string;
}

/** Texts of the list, « Aucun calcul pour l'instant » and the text of a search without a match. */
export const HISTORY_LIST_TEXTS: TextsByLanguage<HistoryListTexts> = Object.freeze({
  fr: {
    empty: "Aucun calcul pour l'instant",
    formatNoMatch: query => `Aucun calcul ne correspond à « ${query} »`
  },
  en: {
    empty: 'No calculations yet',
    formatNoMatch: query => `No calculation matches "${query}"`
  }
});
