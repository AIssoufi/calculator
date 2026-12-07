import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import { createMemoryStorage } from '../history/testUtils';
import type { HistoryStorage } from '../history/types';
import effectsReducer, { chooseEffectsSetting } from './effectsSlice';
import { addEffectsSettingListeners, type EffectsSettingListenerState } from './settingListeners';
import type { EffectsSetting } from './types';

/** Creates a store whose listener keeps the setting of the effects in a storage. */
const setup = (storage: HistoryStorage | null) => {
  const listenerMiddleware = createListenerMiddleware<EffectsSettingListenerState>();
  const removeListeners = addEffectsSettingListeners({
    startListening: listenerMiddleware.startListening,
    storage
  });
  const store = configureStore({
    reducer: { effects: effectsReducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });

  return { store, removeListeners };
};

describe('addEffectsSettingListeners', () => {
  it('keeps each setting chosen', () => {
    const storage = createMemoryStorage();
    const { store } = setup(storage);

    store.dispatch(chooseEffectsSetting('soft'));
    expect(storage.items.get('calculator.effects')).toBe('soft');

    store.dispatch(chooseEffectsSetting('off'));
    expect(storage.items.get('calculator.effects')).toBe('off');
  });

  it('keeps the stored choice when the effects follow the system again', () => {
    const storage = createMemoryStorage({ 'calculator.effects': 'soft' });
    const { store } = setup(storage);

    store.dispatch(chooseEffectsSetting(null));

    expect(storage.items.get('calculator.effects')).toBe('soft');
  });

  it('writes nothing for an unknown setting, which the slice ignores', () => {
    const storage = createMemoryStorage({ 'calculator.effects': 'full' });
    const { store } = setup(storage);

    store.dispatch(chooseEffectsSetting('loud' as unknown as EffectsSetting));

    expect(storage.items.get('calculator.effects')).toBe('full');
  });

  it('keeps the choice in the store without a storage, or with a refused one', () => {
    const refused = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Full', 'QuotaExceededError');
      }
    };

    for (const storage of [null, refused]) {
      const { store } = setup(storage);

      expect(() => store.dispatch(chooseEffectsSetting('off'))).not.toThrow();
      expect(store.getState().effects.setting).toBe('off');
    }
  });

  it('stops writing once removed', () => {
    const storage = createMemoryStorage();
    const { store, removeListeners } = setup(storage);

    removeListeners();
    store.dispatch(chooseEffectsSetting('soft'));

    expect(storage.items.has('calculator.effects')).toBe(false);
  });
});
