import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import { reloadPage } from '../history/actions';
import toastReducer from '../toast/toastSlice';
import { addSettingsListeners, type SettingsListenerState } from './listeners';
import settingsReducer, {
  openSettingsPanel,
  reportSettingsUnavailable,
  selectOpenSettingsSection
} from './settingsSlice';

/** Creates a store whose listener closes the Settings panel that fails to load and says so. */
const setup = () => {
  const listenerMiddleware = createListenerMiddleware<SettingsListenerState>();
  const removeListeners = addSettingsListeners({
    startListening: listenerMiddleware.startListening
  });
  const store = configureStore({
    reducer: { settings: settingsReducer, toast: toastReducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });

  return { store, removeListeners };
};

describe('addSettingsListeners', () => {
  it('closes a panel that fails to load, and offers to reload the page', () => {
    const { store } = setup();

    store.dispatch(openSettingsPanel('shortcuts'));
    store.dispatch(reportSettingsUnavailable());

    expect(selectOpenSettingsSection(store.getState())).toBeNull();
    expect(store.getState().toast.shown).toMatchObject({
      message: 'Réglages indisponibles',
      tone: 'error',
      action: { label: 'Recharger', dispatched: reloadPage() }
    });
  });

  it('says so even when no panel was open', () => {
    const { store } = setup();

    store.dispatch(reportSettingsUnavailable());

    expect(selectOpenSettingsSection(store.getState())).toBeNull();
    expect(store.getState().toast.shown?.message).toBe('Réglages indisponibles');
  });

  it('stops listening once removed', () => {
    const { store, removeListeners } = setup();

    store.dispatch(openSettingsPanel('effects'));
    removeListeners();
    store.dispatch(reportSettingsUnavailable());

    expect(selectOpenSettingsSection(store.getState())).toBe('effects');
    expect(store.getState().toast.shown).toBeNull();
  });
});
