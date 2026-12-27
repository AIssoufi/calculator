import { createAction, type PayloadAction } from '@reduxjs/toolkit';

import { createPlainSlice } from '../../utils/createPlainSlice';
import type { Language } from './types';

/**
 * State of the language slice: the language that the page shows. The texts themselves come from
 * `getTexts` and `chooseTexts`, which the listeners read too; this state tells React when they
 * change, so that the app draws them again.
 */
export interface LanguageSliceState {
  /** Language of the texts on the page. */
  shown: Language;
}

/** Part of the root state that the selectors of this slice read. */
interface LanguageRootState {
  /** State of this slice, under the key the store gives it. */
  language: LanguageSliceState;
}

/** State of a page that just opened: in French, the language of the first script. */
const INITIAL_STATE: LanguageSliceState = { shown: 'fr' };

/** Redux slice of the language that the page shows. */
export const languageSlice = createPlainSlice({
  name: 'language',
  initialState: INITIAL_STATE,
  reducers: {
    /** Tells that the page now shows a language, whose texts are set. */
    languageShown: (_state, action: PayloadAction<Language>) => ({ shown: action.payload })
  }
});

export const { languageShown } = languageSlice.actions;

/**
 * Chooses the language of the page, in « Réglages »: a listener of the store keeps the choice for
 * the next visit, loads the texts and turns the page to them.
 */
export const chooseLanguage = createAction<Language>('language/choose');

/**
 * Selects the language that the page shows.
 *
 * @param state - Root state of the store.
 * @returns The language of the texts on the page.
 */
export const selectLanguage = (state: LanguageRootState): Language => state.language.shown;

/** Reducer of the language slice, which the store holds under the `language` key. */
export default languageSlice.reducer;
