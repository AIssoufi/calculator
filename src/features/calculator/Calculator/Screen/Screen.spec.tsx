import type { UnknownAction } from '@reduxjs/toolkit';
import { act, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';

import { setupStore } from '../../../../app/store';
import {
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressToggleSign
} from '../../calculatorSlice';
import { isOperator } from '../../utils';
import { RESULT_WIDTH_PROPERTY } from './constants';
import { Screen } from './Screen';

const NNBSP = '\u202F';
const MINUS = '\u2212';

/** Actions of one word of a sequence: `=`, `±`, an operator, or digits and `.`. */
const toWordActions = (word: string): UnknownAction[] => {
  if (word === '=') {
    return [pressEquals()];
  }

  if (word === '±') {
    return [pressToggleSign()];
  }

  if (isOperator(word)) {
    return [pressOperator(word)];
  }

  return word.split('').map(key => (key === '.' ? pressDecimalPoint() : pressDigit(key)));
};

/** Actions of the keys of a sequence such as `'48 * 3 + 12 ='`, its words separated by spaces. */
const toActions = (sequence: string) => sequence.split(' ').flatMap(toWordActions);

const renderScreen = (sequence = '') => {
  const store = setupStore();
  const { container } = render(
    <Provider store={store}>
      <Screen />
    </Provider>
  );

  act(() => {
    toActions(sequence).forEach(action => store.dispatch(action));
  });

  return {
    screenElement: container.querySelector('.e-screen'),
    expression: container.querySelector('.e-screen__expr'),
    result: screen.getByRole('status')
  };
};

describe('Screen', () => {
  it('shows 0 and no expression before any key press', () => {
    const { expression, result } = renderScreen();

    expect(result).toHaveTextContent(/^0$/);
    expect(expression).toBeEmptyDOMElement();
  });

  it('announces only the result, not the expression', () => {
    const { expression, result } = renderScreen('48 *');

    expect(screen.getAllByRole('status')).toEqual([result]);
    expect(result).not.toContainElement(expression as HTMLElement);
    expect(expression?.closest('[role="status"]')).toBeNull();
  });

  it('shows the pending operator apart, in magenta', () => {
    const { expression } = renderScreen('48 *');

    expect(expression).toHaveTextContent('48 ×');
    expect(expression?.querySelector('.op')).toHaveTextContent(/^×$/);
  });

  it('holds the whole expression in one text, which a long expression cuts at its start', () => {
    const { expression } = renderScreen('48 * 3 +');
    const text = expression?.querySelector('.e-screen__expr-text');

    expect(expression?.children).toHaveLength(1);
    expect(text).toHaveTextContent('48 × 3 +');
    expect(text?.querySelector('.op')).toHaveTextContent(/^\+$/);
  });

  it('shows the complete expression with no operator apart, and the result', () => {
    const { expression, result } = renderScreen('48 * 3 + 12 =');

    expect(expression).toHaveTextContent('48 × 3 + 12 =');
    expect(expression?.querySelector('.op')).toBeNull();
    expect(result).toHaveTextContent(/^156$/);
  });

  it('shows the result in French', () => {
    const { result } = renderScreen('1250.75 ±');

    expect(result.textContent).toBe(`${MINUS}1${NNBSP}250,75`);
  });

  it('keeps result-xl up to 9 characters', () => {
    const { result } = renderScreen('1250000');

    expect(result.textContent).toBe(`1${NNBSP}250${NNBSP}000`);
    expect(result).toHaveClass('e-screen__result', { exact: true });
  });

  it('turns to result-md beyond 9 characters', () => {
    const { result } = renderScreen('12500000');

    expect(result.textContent).toBe(`12${NNBSP}500${NNBSP}000`);
    expect(result).toHaveClass('e-screen__result e-screen__result--md', { exact: true });
  });

  it('gives the stylesheet the width of the result, to step its size down', () => {
    const { result } = renderScreen('150');

    expect(result.style.getPropertyValue(RESULT_WIDTH_PROPERTY)).toBe('1.592');
  });

  it('writes a large result with its exponent', () => {
    const { result } = renderScreen('123456789 * 123456789 =');

    expect(result.textContent).toBe('1,52415787502e+16');
    expect(result).toHaveClass('e-screen__result--md');
  });

  it('turns red during an error', () => {
    const { screenElement, result } = renderScreen('6 / 0 =');

    expect(result).toHaveTextContent(/^Erreur$/);
    expect(screenElement).toHaveClass('e-screen is-error', { exact: true });
  });

  it('is not red without an error', () => {
    const { screenElement } = renderScreen('6 / 2 =');

    expect(screenElement).toHaveClass('e-screen', { exact: true });
  });
});
