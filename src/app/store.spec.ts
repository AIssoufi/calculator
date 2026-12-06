import { calculatorSlice, pressDigit } from '../features/calculator/calculatorSlice';
import { effectsSlice } from '../features/effects/effectsSlice';
import { clearEffectsRuntime, setEffectsRuntime } from '../features/effects/runtime';
import { createFakeRuntime } from '../features/effects/testUtils';
import { setupStore } from './store';

describe('setupStore', () => {
  it('starts with the initial state of every slice', () => {
    expect(setupStore().getState()).toEqual({
      calculator: calculatorSlice.getInitialState(),
      effects: effectsSlice.getInitialState()
    });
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
