import { configureStore, createListenerMiddleware, type UnknownAction } from '@reduxjs/toolkit';

import { copyText } from '../clipboard/actions';
import { copyResult } from './actions';
import calculatorReducer, {
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressToggleSign
} from './calculatorSlice';
import { OPERATORS } from './constants';
import { addScreenListeners, type ScreenListenerState } from './listeners';
import type { Digit } from './types';

/** Creates a store whose listener copies the result, and records the copies it asks for. */
const setup = () => {
  const listenerMiddleware = createListenerMiddleware<ScreenListenerState>();
  const removeListener = addScreenListeners(listenerMiddleware.startListening);
  const copies: string[] = [];
  const recordCopies = () => (next: (action: unknown) => unknown) => (action: unknown) => {
    if (copyText.match(action as UnknownAction)) {
      copies.push((action as ReturnType<typeof copyText>).payload.text);
    }

    return next(action);
  };
  const store = configureStore({
    reducer: { calculator: calculatorReducer },
    middleware: getDefault => getDefault().prepend(listenerMiddleware.middleware, recordCopies)
  });

  return { store, copies, removeListener };
};

/** Types a number digit by digit, `.` as the decimal point. */
const typeNumber = (store: ReturnType<typeof setup>['store'], text: string) => {
  for (const character of text) {
    store.dispatch(character === '.' ? pressDecimalPoint() : pressDigit(character as Digit));
  }
};

describe('addScreenListeners', () => {
  it('copies the result as a spreadsheet reads it back, without the thousands space (Q45)', () => {
    const { store, copies } = setup();

    typeNumber(store, '1000.5');
    store.dispatch(pressOperator(OPERATORS.ADD));
    typeNumber(store, '250.25');
    store.dispatch(pressEquals());
    store.dispatch(copyResult());

    expect(copies).toEqual(['1250,75']);
  });

  it('copies a negative result with an ordinary minus', () => {
    const { store, copies } = setup();

    typeNumber(store, '7.25');
    store.dispatch(pressToggleSign());
    store.dispatch(copyResult({ x: 120, y: 80 }));

    expect(copies).toEqual(['-7,25']);
  });

  it('copies a large result in exponent notation', () => {
    const { store, copies } = setup();

    typeNumber(store, '123456789');
    store.dispatch(pressOperator(OPERATORS.MULTIPLY));
    typeNumber(store, '123456789');
    store.dispatch(pressEquals());
    store.dispatch(copyResult());

    expect(copies).toEqual(['1,52415787502e+16']);
  });

  it('copies the 0 of a calculator that just opened', () => {
    const { store, copies } = setup();

    store.dispatch(copyResult());

    expect(copies).toEqual(['0']);
  });

  it('copies a number being typed without its trailing comma', () => {
    const { store, copies } = setup();

    typeNumber(store, '12.');
    store.dispatch(copyResult());

    expect(copies).toEqual(['12']);
  });

  it('copies nothing during an error', () => {
    const { store, copies } = setup();

    typeNumber(store, '1');
    store.dispatch(pressOperator(OPERATORS.DIVIDE));
    typeNumber(store, '0');
    store.dispatch(pressEquals());
    store.dispatch(copyResult());

    expect(copies).toEqual([]);
  });

  it('leaves the engine as it was', () => {
    const { store } = setup();

    typeNumber(store, '42');
    const before = store.getState().calculator;

    store.dispatch(copyResult());

    expect(store.getState().calculator).toBe(before);
  });

  it('stops listening once removed', () => {
    const { store, copies, removeListener } = setup();

    removeListener();
    store.dispatch(copyResult());

    expect(copies).toEqual([]);
  });
});
