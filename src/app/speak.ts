import type { Dispatch } from '@reduxjs/toolkit';

import { getTexts, setLanguage, type SetLanguageParams } from '../features/language/language';
import { languageShown } from '../features/language/languageSlice';
import { APP_TEXTS } from './App/texts';

/** Parameters of {@link speak}. */
interface SpeakParams extends SetLanguageParams {
  /** `dispatch` of the store, whose state then tells the app to draw its texts again. */
  dispatch: Dispatch;
}

/**
 * Turns the page to a language, at once: the texts and the numbers of the app, the language that
 * the page declares, which screen readers pronounce it in, and the title of its tab.
 *
 * @example speak({ language: 'en', translations: ENGLISH_TRANSLATIONS, dispatch: store.dispatch })
 */
export const speak = ({ language, translations, dispatch }: SpeakParams): void => {
  setLanguage({ language, translations });
  document.documentElement.lang = language;
  document.title = getTexts(APP_TEXTS).title;
  dispatch(languageShown(language));
};
