import type { Dispatch, TypedStartListening } from '@reduxjs/toolkit';

import type { HistoryStorage } from '../history/types';
import { reportSettingsUnavailable } from '../settings/settingsSlice';
import type { SetLanguageParams, Translations } from './language';
import { chooseLanguage, type LanguageSliceState } from './languageSlice';
import { writeChosenLanguage } from './storage';
import { isLanguage } from './utils';

/** Part of the root state that the listener of the language needs. */
export interface LanguageListenerState {
  /** State of the language slice. */
  language: LanguageSliceState;
}

/** Parameters of {@link addLanguageListeners}. */
interface AddLanguageListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: TypedStartListening<LanguageListenerState>;
  /** Storage the choice is kept in, or `null` to keep it for the visit only. */
  storage: HistoryStorage | null;
  /** Loads the English texts of the first script; gives `null` when they do not load. */
  loadEnglish: () => Promise<Translations | null>;
  /** Turns the page to a language whose texts are loaded, and has the app draw them. */
  speak: (params: SetLanguageParams & { dispatch: Dispatch }) => void;
}

/**
 * Turns the page to each language chosen in « Réglages », and keeps the choice for the next visit.
 * The last choice wins while the English texts still load. When they do not load, the page stays as
 * it is, and the toast « Réglages indisponibles · Recharger » offers the reload that tries again.
 * A value that is not a language of the app changes nothing.
 *
 * @returns A function that removes the listener.
 */
export const addLanguageListeners = ({
  startListening,
  storage,
  loadEnglish,
  speak
}: AddLanguageListenersParams): (() => void) =>
  startListening({
    actionCreator: chooseLanguage,
    effect: async ({ payload: language }, { cancelActiveListeners, signal, dispatch }) => {
      if (!isLanguage(language)) {
        return;
      }

      cancelActiveListeners();
      writeChosenLanguage({ storage, language });

      const translations = language === 'en' ? await loadEnglish() : undefined;

      if (signal.aborted) {
        return;
      }

      if (translations === null) {
        dispatch(reportSettingsUnavailable());
        return;
      }

      speak({ language, translations, dispatch });
    }
  });
