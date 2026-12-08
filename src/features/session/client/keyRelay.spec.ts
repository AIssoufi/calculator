import { describe, expect, it, vi } from 'vitest';

import { setupStore } from '../../../app/store';
import {
  applySessionState,
  pressAllClear,
  pressDigit,
  pressOperator
} from '../../calculator/calculatorSlice';
import { showToast } from '../../toast/toastSlice';
import { listenToLocalKeys } from './keyRelay';
import { stateAfter } from './testUtils';

describe('listenToLocalKeys', () => {
  it('tells each key pressed, by its identifier, once the calculator applied it', () => {
    const store = setupStore();
    const entries: string[] = [];

    listenToLocalKeys({
      dispatch: store.dispatch,
      onKey: key => entries.push(`${key}:${store.getState().calculator.engine.entry}`)
    });
    store.dispatch(pressDigit('7'));
    store.dispatch(pressDigit('8'));
    store.dispatch(pressOperator('+'));

    expect(entries).toEqual(['digit-7:7', 'digit-8:78', 'operator-+:']);
  });

  it('tells the clear key', () => {
    const store = setupStore();
    const onKey = vi.fn();

    listenToLocalKeys({ dispatch: store.dispatch, onKey });
    store.dispatch(pressAllClear());

    expect(onKey).toHaveBeenCalledWith('clear');
  });

  it('leaves out the actions that are no key, a state of the session included', () => {
    const store = setupStore();
    const onKey = vi.fn();

    listenToLocalKeys({ dispatch: store.dispatch, onKey });
    store.dispatch(applySessionState(stateAfter(['digit-1'])));
    store.dispatch(showToast({ message: 'Copié' }));

    expect(onKey).not.toHaveBeenCalled();
  });

  it('stops telling once removed', () => {
    const store = setupStore();
    const onKey = vi.fn();
    const stop = listenToLocalKeys({ dispatch: store.dispatch, onKey });

    stop();
    store.dispatch(pressDigit('1'));

    expect(onKey).not.toHaveBeenCalled();
  });

  it('removes nothing from a store that gives no way to', () => {
    const stop = listenToLocalKeys({ dispatch: vi.fn(), onKey: vi.fn() });

    expect(() => stop()).not.toThrow();
  });
});
