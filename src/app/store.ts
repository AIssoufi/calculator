import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import accountReducer from '../features/account/accountSlice';
import {
  addAccountListeners,
  type AccountListenerState,
  type AccountPage
} from '../features/account/listeners';
import { startAccount } from '../features/account/startAccount';
import calculatorReducer from '../features/calculator/calculatorSlice';
import { addScreenListeners, type ScreenListenerState } from '../features/calculator/listeners';
import {
  addClipboardListeners,
  type ClipboardListenerState
} from '../features/clipboard/listeners';
import type { ClipboardWriter } from '../features/clipboard/types';
import effectsReducer from '../features/effects/effectsSlice';
import { addEffectsListeners, type EffectsListenerState } from '../features/effects/listeners';
import {
  addEffectsSettingListeners,
  type EffectsSettingListenerState
} from '../features/effects/settingListeners';
import { readEffectsSetting } from '../features/effects/utils/storage';
import { addTrailListeners } from '../features/effects/trailListeners';
import historyReducer, { createHistoryState } from '../features/history/historySlice';
import { addHistoryListeners, type HistoryListenerState } from '../features/history/listeners';
import { followOtherTabs } from '../features/history/otherTabs';
import { addHistorySyncTrigger, type SyncStartModule } from '../features/history/sync/trigger';
import type { HistoryStorage } from '../features/history/types';
import {
  addHistoryUiListeners,
  type HistoryUiListenerState
} from '../features/history/uiListeners';
import { getLocalStorage, readHistory, readPanelOpen } from '../features/history/utils/storage';
import historyViewReducer, { createHistoryViewState } from '../features/history/viewSlice';
import languageReducer from '../features/language/languageSlice';
import { addLanguageListeners, type LanguageListenerState } from '../features/language/listeners';
import { addShareListeners, type ShareListenerState } from '../features/share/listeners';
import shareReducer from '../features/share/shareSlice';
import { addSettingsListeners, type SettingsListenerState } from '../features/settings/listeners';
import settingsReducer from '../features/settings/settingsSlice';
import { addToastListeners, type ToastListenerState } from '../features/toast/listeners';
import toastReducer from '../features/toast/toastSlice';
import { getToastDuration } from '../features/toast/utils';
import { loadEnglish } from './loadEnglish';
import { speak } from './speak';

/**
 * Reads a CSS variable of the root of the document, as `tokens.css` of the design system defines
 * it.
 *
 * @param name - Name of the variable, with its leading `--`.
 * @returns Its value, or `''` when the page does not define it.
 */
const readDocumentProperty = (name: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name);

/** Reloads the page, which loads again a chunk that failed to load. */
const reloadDocument = () => {
  window.location.reload();
};

/** Parameters of {@link setupStore}. */
interface SetupStoreParams {
  /**
   * Storage the history and the setting of the effects are read from and written to, and the
   * language chosen is written to; without one, the history starts empty, the effects follow the
   * system, and all three stay in memory, as in the tests. @default null
   */
  storage?: HistoryStorage | null;
  /**
   * Clipboard the results and the links are copied to; without one, a copy shows « Copie
   * impossible ». @default null
   */
  clipboard?: ClipboardWriter | null;
  /**
   * Gives the value of a CSS variable of the design system, by its name with its leading `--`, from
   * which the toasts read how long they stay. @default the computed style of the document
   */
  readProperty?: (name: string) => string;
  /**
   * Reloads the page, from « Recharger » of the toast « Historique indisponible ».
   * @default `location.reload` of the window
   */
  reload?: () => void;
  /**
   * The page, whose address a sign-in starts from and which a sign-out leaves for the calculator.
   * @default `location` of the window
   */
  page?: AccountPage;
  /**
   * Loads the sync of the account history once a user signed in. @default the chunk of the client
   * of the Worker for the account
   */
  loadHistorySync?: () => Promise<SyncStartModule>;
}

/**
 * Creates a store holding the calculator, the setting of the effects, the history, where it shows,
 * the language of the page, the Share dialog, the Settings panel, the account and the toast, with
 * its own listener middleware, which plays the effects of each key action, records each
 * calculation, writes the history, the setting of the effects and the language chosen to the
 * storage, turns the page to that language, shows and hides the toasts, copies the results and
 * talks to the Worker for the account (decisions 0017 and 0019).
 * The app uses the single `store` below; each test creates its own, so no state leaks between
 * tests.
 *
 * @returns A new store, typed with the state and the actions of its slices.
 */
export const setupStore = ({
  storage = null,
  clipboard = null,
  readProperty = readDocumentProperty,
  reload = reloadDocument,
  page = window.location,
  loadHistorySync
}: SetupStoreParams = {}) => {
  const listenerMiddleware = createListenerMiddleware<
    AccountListenerState &
      ClipboardListenerState &
      EffectsListenerState &
      EffectsSettingListenerState &
      HistoryListenerState &
      HistoryUiListenerState &
      LanguageListenerState &
      ScreenListenerState &
      SettingsListenerState &
      ShareListenerState &
      ToastListenerState
  >();

  addAccountListeners({ startListening: listenerMiddleware.startListening, storage, page });
  addEffectsListeners(listenerMiddleware.startListening);
  addEffectsSettingListeners({ startListening: listenerMiddleware.startListening, storage });
  addHistoryListeners({ startListening: listenerMiddleware.startListening, storage });
  addHistorySyncTrigger({
    startListening: listenerMiddleware.startListening,
    storage,
    load: loadHistorySync
  });
  addTrailListeners(listenerMiddleware.startListening);
  addHistoryUiListeners({
    startListening: listenerMiddleware.startListening,
    storage,
    reload
  });
  addLanguageListeners({
    startListening: listenerMiddleware.startListening,
    storage,
    loadEnglish,
    speak
  });
  addShareListeners({ startListening: listenerMiddleware.startListening });
  addSettingsListeners({ startListening: listenerMiddleware.startListening });
  addScreenListeners(listenerMiddleware.startListening);
  addClipboardListeners({ startListening: listenerMiddleware.startListening, clipboard });
  addToastListeners({
    startListening: listenerMiddleware.startListening,
    readDuration: toast => getToastDuration({ toast, readProperty })
  });

  return configureStore({
    reducer: {
      account: accountReducer,
      calculator: calculatorReducer,
      effects: effectsReducer,
      history: historyReducer,
      historyView: historyViewReducer,
      language: languageReducer,
      share: shareReducer,
      settings: settingsReducer,
      toast: toastReducer
    },
    preloadedState: {
      effects: { setting: readEffectsSetting(storage) },
      history: createHistoryState(readHistory({ storage, now: Date.now() })),
      historyView: createHistoryViewState({ isPanelOpen: readPanelOpen(storage) })
    },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });
};

/** Local storage of the browser, or `null` when it refuses it. */
const browserStorage = getLocalStorage();

/** Store of the app, which `index.tsx` provides to the components, with the local storage. */
export const store = setupStore({
  storage: browserStorage,
  clipboard: navigator.clipboard ?? null
});

if (browserStorage) {
  followOtherTabs({ target: window, storage: browserStorage, dispatch: store.dispatch });
}

startAccount({
  dispatch: store.dispatch,
  storage: browserStorage,
  href: window.location.href,
  replaceAddress: address => {
    window.history.replaceState(window.history.state, '', address);
  }
});
