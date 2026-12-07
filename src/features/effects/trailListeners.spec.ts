import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import calculatorReducer from '../calculator/calculatorSlice';
import { reuseHistoryEntry } from '../history/actions';
import historyReducer, { addHistoryEntry } from '../history/historySlice';
import type { EffectsListenerState } from './listeners';
import { clearEffectsRuntime, setEffectsRuntime } from './runtime';
import { createFakeRuntime } from './testUtils';
import { addTrailListeners } from './trailListeners';

/** A calculation of the history, as the recording listener adds it. */
const CALCULATION = Object.freeze({
  expression: [
    { type: 'number' as const, value: '12' },
    { type: 'operator' as const, operator: '+' as const },
    { type: 'number' as const, value: '3' }
  ],
  result: '15'
});

/** Creates a store whose listener middleware plays the Envol, with the fake engines given. */
const setup = (runtime: ReturnType<typeof createFakeRuntime> | null = createFakeRuntime()) => {
  const listenerMiddleware = createListenerMiddleware<EffectsListenerState>();
  const removeListeners = addTrailListeners(listenerMiddleware.startListening);
  const store = configureStore({
    reducer: { calculator: calculatorReducer, history: historyReducer },
    middleware: getDefault => getDefault().prepend(listenerMiddleware.middleware)
  });

  if (runtime) {
    setEffectsRuntime(runtime);
  }

  return { store, runtime, removeListeners };
};

/** Puts on the page a screen with its result and the row of a calculation. */
const showRow = (entryId: string) => {
  document.body.innerHTML = `
    <div class="e-screen"><div class="e-screen__result">15</div></div>
    <ul><li data-entry-id="${entryId}">12 + 3 = 15</li></ul>
  `;
};

let cleanUp: () => void = () => undefined;

afterEach(() => {
  cleanUp();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('addTrailListeners', () => {
  const start = (...args: Parameters<typeof setup>) => {
    const context = setup(...args);

    cleanUp = () => {
      context.removeListeners();

      if (context.runtime) {
        clearEffectsRuntime(context.runtime);
      }
    };

    return context;
  };

  it('flies from the screen to the new row once the line of = has cleared (J89)', async () => {
    vi.useFakeTimers();
    const { store, runtime } = start();

    store.dispatch(addHistoryEntry(CALCULATION));
    showRow(store.getState().history.entries[0].id);

    expect(runtime?.fx.trail).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(runtime?.tokens.durations.sweep ?? 0);

    expect(runtime?.fx.trail).toHaveBeenCalledOnce();
    expect(runtime?.fx.trail).toHaveBeenCalledWith(
      expect.objectContaining({ color: runtime?.tokens.colors.amber })
    );
  });

  it('flies at once from a reused row back to the result', () => {
    const { store, runtime } = start();
    showRow('reused');

    store.dispatch(reuseHistoryEntry({ id: 'reused', result: '15' }));

    expect(runtime?.fx.trail).toHaveBeenCalledWith(
      expect.objectContaining({ color: runtime?.tokens.colors.cyan })
    );
  });

  it('plays nothing without the engines of the page', async () => {
    vi.useFakeTimers();
    const { store } = start(null);
    showRow('reused');

    expect(() => store.dispatch(reuseHistoryEntry({ id: 'reused', result: '15' }))).not.toThrow();
    store.dispatch(addHistoryEntry(CALCULATION));
    await vi.runAllTimersAsync();
  });

  it('plays nothing once the engines leave the page during the wait', async () => {
    vi.useFakeTimers();
    const { store, runtime } = start();

    store.dispatch(addHistoryEntry(CALCULATION));
    showRow(store.getState().history.entries[0].id);

    if (runtime) {
      clearEffectsRuntime(runtime);
    }
    await vi.runAllTimersAsync();

    expect(runtime?.fx.trail).not.toHaveBeenCalled();
  });

  it('plays nothing once the listeners are removed', () => {
    const { store, runtime, removeListeners } = start();
    showRow('reused');

    removeListeners();
    store.dispatch(reuseHistoryEntry({ id: 'reused', result: '15' }));

    expect(runtime?.fx.trail).not.toHaveBeenCalled();
  });
});
