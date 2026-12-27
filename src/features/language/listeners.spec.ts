import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import { reloadPage } from '../history/actions';
import { createMemoryStorage } from '../history/testUtils';
import type { HistoryStorage } from '../history/types';
import settingsReducer, {
  openSettingsPanel,
  selectOpenSettingsSection
} from '../settings/settingsSlice';
import toastReducer from '../toast/toastSlice';
import type { Translations } from './language';
import languageReducer, { chooseLanguage, languageShown } from './languageSlice';
import { addLanguageListeners, type LanguageListenerState } from './listeners';
import type { Language } from './types';

/** English texts of the tests, which hold none. */
const TRANSLATIONS: Translations = new Map();

/** Parameters of {@link setup}. */
interface SetupParams {
  /** Storage of the choice. @default a storage in memory */
  storage?: HistoryStorage | null;
  /** Loads the English texts. @default a load that succeeds */
  loadEnglish?: () => Promise<Translations | null>;
}

/** Creates a store whose listener turns the page to the languages chosen, with mocks for the page. */
const setup = ({
  storage = createMemoryStorage(),
  loadEnglish = () => Promise.resolve(TRANSLATIONS)
}: SetupParams = {}) => {
  const listenerMiddleware = createListenerMiddleware<LanguageListenerState>();
  const speak = vi.fn<Parameters<typeof addLanguageListeners>[0]['speak']>(
    ({ language, dispatch }) => {
      dispatch(languageShown(language));
    }
  );
  const removeListeners = addLanguageListeners({
    startListening: listenerMiddleware.startListening,
    storage,
    loadEnglish,
    speak
  });
  const store = configureStore({
    reducer: { language: languageReducer, settings: settingsReducer, toast: toastReducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });

  return { store, speak, removeListeners };
};

/** Lets the listeners run, up to the texts that a test holds back. */
const settle = () => new Promise(resolve => setTimeout(resolve));

describe('addLanguageListeners', () => {
  it('turns the page to English with its texts, and keeps the choice', async () => {
    const storage = createMemoryStorage();
    const { store, speak } = setup({ storage });

    store.dispatch(chooseLanguage('en'));
    await settle();

    expect(speak).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ language: 'en', translations: TRANSLATIONS })
    );
    expect(store.getState().language.shown).toBe('en');
    expect(storage.items.get('calculator.language')).toBe('en');
  });

  it('turns the page to French without loading anything, and keeps the choice', async () => {
    const storage = createMemoryStorage({ 'calculator.language': 'en' });
    const loadEnglish = vi.fn(() => Promise.resolve(TRANSLATIONS));
    const { store, speak } = setup({ storage, loadEnglish });

    store.dispatch(chooseLanguage('fr'));
    await settle();

    expect(loadEnglish).not.toHaveBeenCalled();
    expect(speak).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ language: 'fr' }));
    expect(storage.items.get('calculator.language')).toBe('fr');
  });

  it('follows the last choice when the English texts arrive after it', async () => {
    const storage = createMemoryStorage();
    let finishLoad: (translations: Translations) => void = () => {};
    const { store, speak } = setup({
      storage,
      loadEnglish: () =>
        new Promise(resolve => {
          finishLoad = resolve;
        })
    });

    store.dispatch(chooseLanguage('en'));
    store.dispatch(chooseLanguage('fr'));
    finishLoad(TRANSLATIONS);
    await settle();

    expect(speak).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ language: 'fr' }));
    expect(store.getState().language.shown).toBe('fr');
    expect(storage.items.get('calculator.language')).toBe('fr');
  });

  it('keeps the page as it is and says so in English when the English texts do not load', async () => {
    const storage = createMemoryStorage();
    const { store, speak } = setup({
      storage,
      loadEnglish: () => Promise.resolve(null)
    });

    store.dispatch(openSettingsPanel('effects'));
    store.dispatch(chooseLanguage('en'));
    await settle();

    expect(speak).not.toHaveBeenCalled();
    expect(store.getState().language.shown).toBe('fr');
    expect(selectOpenSettingsSection(store.getState())).toBeNull();
    expect(store.getState().toast.shown).toMatchObject({
      message: 'English unavailable',
      tone: 'error',
      action: { label: 'Reload', dispatched: reloadPage() },
      lang: 'en'
    });
    // The reload that the toast offers opens the page in the language chosen.
    expect(storage.items.get('calculator.language')).toBe('en');
  });

  it('says nothing about English that did not load once French is chosen again', async () => {
    let failLoad: (translations: null) => void = () => {};
    const { store } = setup({
      loadEnglish: () =>
        new Promise(resolve => {
          failLoad = resolve;
        })
    });

    store.dispatch(openSettingsPanel('effects'));
    store.dispatch(chooseLanguage('en'));
    store.dispatch(chooseLanguage('fr'));
    failLoad(null);
    await settle();

    expect(store.getState().toast.shown).toBeNull();
    expect(selectOpenSettingsSection(store.getState())).toBe('effects');
  });

  it('turns the page without a storage, or with a refused one', async () => {
    const refused = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Full', 'QuotaExceededError');
      }
    };

    for (const storage of [null, refused]) {
      const { store } = setup({ storage });

      store.dispatch(chooseLanguage('en'));
      await settle();

      expect(store.getState().language.shown).toBe('en');
    }
  });

  it.each(['de', '', 'EN', null, undefined, 1])(
    'changes nothing for %j, which the app does not speak',
    async value => {
      const storage = createMemoryStorage({ 'calculator.language': 'fr' });
      const { store, speak } = setup({ storage });

      store.dispatch(chooseLanguage(value as unknown as Language));
      await settle();

      expect(speak).not.toHaveBeenCalled();
      expect(storage.items.get('calculator.language')).toBe('fr');
    }
  );

  it('stops listening once removed', async () => {
    const { store, speak, removeListeners } = setup();

    removeListeners();
    store.dispatch(chooseLanguage('en'));
    await settle();

    expect(speak).not.toHaveBeenCalled();
  });
});
