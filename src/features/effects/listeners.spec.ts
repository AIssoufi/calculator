import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import calculatorReducer, {
  pressAllClear,
  pressDigit,
  pressEquals,
  pressOperator
} from '../calculator/calculatorSlice';
import { copyResult } from '../calculator/actions';
import { OPERATORS } from '../calculator/constants';
import { addEffectsListeners, type EffectsListenerState } from './listeners';
import { clearEffectsRuntime, setEffectsRuntime } from './runtime';
import { createFakeRuntime } from './testUtils';

/** A page with the keys used here, the screen and its result. */
const PAGE = `
  <div class="e-screen"><div class="e-screen__result">0</div></div>
  <button data-key-id="digit-7">7</button>
  <button data-key-id="digit-0">0</button>
  <button data-key-id="operator-/">÷</button>
  <button data-key-id="operator-+">+</button>
  <button data-key-id="equals">=</button>
  <button data-key-id="clear">AC</button>
`;

/** Creates a store whose listener middleware plays the effects, with the fake engines given. */
const setup = (runtime: ReturnType<typeof createFakeRuntime> | null = createFakeRuntime()) => {
  const listenerMiddleware = createListenerMiddleware<EffectsListenerState>();
  const removeListener = addEffectsListeners(listenerMiddleware.startListening);
  const store = configureStore({
    reducer: { calculator: calculatorReducer },
    middleware: getDefault => getDefault().prepend(listenerMiddleware.middleware)
  });

  if (runtime) {
    setEffectsRuntime(runtime);
  }

  return { store, runtime, removeListener };
};

let cleanUp: () => void = () => undefined;

beforeEach(() => {
  document.body.innerHTML = PAGE;
});

afterEach(() => {
  cleanUp();
  document.body.innerHTML = '';
});

describe('addEffectsListeners', () => {
  const start = (...args: Parameters<typeof setup>) => {
    const context = setup(...args);

    cleanUp = () => {
      if (context.runtime) {
        clearEffectsRuntime(context.runtime);
      }
    };

    return context;
  };

  it('plays the effects of a key action, on the dust and above the calculator', () => {
    const { store, runtime } = start();

    store.dispatch(pressDigit('7'));

    expect(runtime?.ambient.wave).toHaveBeenCalledOnce();
    expect(runtime?.fx.burst).toHaveBeenCalledOnce();
  });

  it('plans from the states of the engine before and after the action', () => {
    const { store, runtime } = start();

    store.dispatch(pressDigit('7'));
    store.dispatch(pressOperator(OPERATORS.DIVIDE));
    store.dispatch(pressDigit('0'));
    store.dispatch(pressEquals());

    expect(runtime?.fx.shards).toHaveBeenCalledOnce();
    expect(runtime?.fx.lineClear).not.toHaveBeenCalled();
  });

  it('dissolves the number shown before AC, not the zero after it', () => {
    const { store, runtime } = start();

    store.dispatch(pressDigit('7'));
    store.dispatch(pressOperator(OPERATORS.ADD));
    store.dispatch(pressAllClear());

    expect(runtime?.fx.dissolve).toHaveBeenCalledWith(expect.objectContaining({ text: '7' }));
  });

  it('ignores the actions that press no key', () => {
    const { store, runtime } = start();

    store.dispatch({ type: 'effects/chooseEffectsSetting', payload: 'soft' });

    expect(runtime?.ambient.wave).not.toHaveBeenCalled();
  });

  it('plays nothing, without throwing, while no canvas is mounted', () => {
    const { store } = start(null);

    expect(() => store.dispatch(pressDigit('7'))).not.toThrow();
  });

  it('plays a small cyan burst from the point of a copy of the result', () => {
    const { store, runtime } = start();

    store.dispatch(copyResult({ x: 60, y: 40 }));

    expect(runtime?.fx.burst).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ x: 60, y: 40, colors: [runtime?.tokens.colors.cyan] })
    );
  });

  it('plays no burst for a copy during an error, which copies nothing', () => {
    const { store, runtime } = start();

    store.dispatch(pressDigit('7'));
    store.dispatch(pressOperator(OPERATORS.DIVIDE));
    store.dispatch(pressDigit('0'));
    store.dispatch(pressEquals());
    vi.mocked(runtime!.fx.burst).mockClear();
    store.dispatch(copyResult());

    expect(runtime?.fx.burst).not.toHaveBeenCalled();
  });

  it('plays no burst, without throwing, while no canvas is mounted', () => {
    const { store } = start(null);

    expect(() => store.dispatch(copyResult())).not.toThrow();
  });

  it('stops listening once removed', () => {
    const { store, runtime, removeListener } = start();

    removeListener();
    store.dispatch(pressDigit('7'));

    expect(runtime?.ambient.wave).not.toHaveBeenCalled();

    store.dispatch(copyResult());

    expect(runtime?.fx.burst).not.toHaveBeenCalled();
  });
});
