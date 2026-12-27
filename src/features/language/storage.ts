import type { HistoryStorage } from '../history/types';
import { LANGUAGE_STORAGE_KEY } from './constants';
import type { Language } from './types';
import { isLanguage } from './utils';

/**
 * Reads the language chosen at an earlier visit. A storage that is missing or refused, and a value
 * that is not a language of the app, written by hand or by another version, give none: the page
 * then follows the browser, as before any choice.
 *
 * @param storage - Storage to read, or `null` when the browser gives none.
 * @returns The language chosen, or `null` to follow the browser.
 */
export const readChosenLanguage = (storage: HistoryStorage | null): Language | null => {
  try {
    const value = storage?.getItem(LANGUAGE_STORAGE_KEY);

    return isLanguage(value) ? value : null;
  } catch {
    return null;
  }
};

/** Parameters of {@link writeChosenLanguage}. */
interface WriteChosenLanguageParams {
  /** Storage to write, or `null` when the browser gives none. */
  storage: HistoryStorage | null;
  /** Language chosen. */
  language: Language;
}

/**
 * Keeps the language chosen for the next visit. A storage that is missing, full or refused keeps
 * the choice for the visit only.
 */
export const writeChosenLanguage = ({ storage, language }: WriteChosenLanguageParams): void => {
  try {
    storage?.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // The page still changes its language, until it closes.
  }
};
