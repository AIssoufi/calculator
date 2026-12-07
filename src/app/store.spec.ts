import {
  calculatorSlice,
  pressDigit,
  pressEquals,
  pressOperator
} from '../features/calculator/calculatorSlice';
import { OPERATORS } from '../features/calculator/constants';
import { chooseEffectsSetting, effectsSlice } from '../features/effects/effectsSlice';
import { clearEffectsRuntime, setEffectsRuntime } from '../features/effects/runtime';
import { createFakeRuntime } from '../features/effects/testUtils';
import { HISTORY_STORAGE_KEY } from '../features/history/constants';
import { historySlice } from '../features/history/historySlice';
import { historyViewSlice } from '../features/history/viewSlice';
import { shareSlice } from '../features/share/shareSlice';
import { settingsSlice } from '../features/settings/settingsSlice';
import { createMemoryStorage, createTestEntry } from '../features/history/testUtils';
import { toastSlice } from '../features/toast/toastSlice';
import { setupStore } from './store';

describe('setupStore', () => {
  it('starts with the initial state of every slice', () => {
    expect(setupStore().getState()).toEqual({
      calculator: calculatorSlice.getInitialState(),
      effects: effectsSlice.getInitialState(),
      history: historySlice.getInitialState(),
      historyView: historyViewSlice.getInitialState(),
      share: shareSlice.getInitialState(),
      settings: settingsSlice.getInitialState(),
      toast: toastSlice.getInitialState()
    });
  });

  it('reads the history from the storage given, and records each calculation in it', () => {
    const entry = createTestEntry();
    const storage = createMemoryStorage({
      [HISTORY_STORAGE_KEY]: JSON.stringify({ version: 1, entries: [entry] })
    });
    const store = setupStore({ storage });

    expect(store.getState().history.entries).toEqual([entry]);

    store.dispatch(pressDigit('2'));
    store.dispatch(pressOperator(OPERATORS.ADD));
    store.dispatch(pressDigit('3'));
    store.dispatch(pressEquals());

    const stored = JSON.parse(storage.items.get(HISTORY_STORAGE_KEY) ?? 'null');
    expect(stored.entries).toEqual(store.getState().history.entries);
    expect(stored.entries).toHaveLength(2);
  });

  it('starts with an empty history from a storage that holds unreadable data', () => {
    const storage = createMemoryStorage({ [HISTORY_STORAGE_KEY]: '{not json' });

    expect(setupStore({ storage }).getState().history).toEqual(historySlice.getInitialState());
  });

  it('reads the setting of the effects from the storage given, and keeps each new one in it', () => {
    const storage = createMemoryStorage({ 'calculator.effects': 'soft' });
    const store = setupStore({ storage });

    expect(store.getState().effects.setting).toBe('soft');

    store.dispatch(chooseEffectsSetting('off'));

    expect(storage.items.get('calculator.effects')).toBe('off');
    expect(setupStore({ storage }).getState().effects.setting).toBe('off');
  });

  it('lets the effects follow the system from a storage that holds a corrupt setting', () => {
    const storage = createMemoryStorage({ 'calculator.effects': 'loud' });

    expect(setupStore({ storage }).getState().effects).toEqual(effectsSlice.getInitialState());
  });

  it('creates a new store on each call, so a dispatch never reaches another store', () => {
    const firstStore = setupStore();
    const secondStore = setupStore();

    firstStore.dispatch(pressDigit('7'));

    expect(firstStore.getState().calculator.engine.entry).toBe('7');
    expect(secondStore.getState().calculator).toEqual(calculatorSlice.getInitialState());
  });

  it('plays the effects of the key actions on the engines of the page', () => {
    const runtime = createFakeRuntime();

    document.body.innerHTML = '<button data-key-id="digit-7">7</button>';
    setEffectsRuntime(runtime);
    setupStore().dispatch(pressDigit('7'));
    clearEffectsRuntime(runtime);
    document.body.innerHTML = '';

    expect(runtime.ambient.wave).toHaveBeenCalledOnce();
    expect(runtime.fx.burst).toHaveBeenCalledOnce();
  });
});
