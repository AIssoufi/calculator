import type { UnknownAction } from '@reduxjs/toolkit';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';

import { setupStore } from '../../../../app/store';
import {
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressToggleSign
} from '../../calculatorSlice';
import { KEY_IDS } from '../../constants';
import { isOperator } from '../../utils';
import { RESULT_WIDTH_PROPERTY } from './constants';
import { Screen } from './Screen';

/** Adds the key `=` of the keypad to the page, which takes the focus after an error, and gives it. */
const addEqualsKey = (): HTMLButtonElement => {
  const equalsKey = document.createElement('button');

  equalsKey.dataset.keyId = KEY_IDS.equals;

  return document.body.appendChild(equalsKey);
};

afterEach(() => {
  document.body.innerHTML = '';
});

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
  const writeText = vi.fn(() => Promise.resolve());
  const store = setupStore({ clipboard: { writeText } });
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
    result: screen.getByRole('status'),
    copyButton: screen.queryByRole('button', { name: 'Copier le résultat' }),
    store,
    writeText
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

  it('keeps the result out of the live regions in a shared session, which announces it itself', () => {
    render(
      <Provider store={setupStore()}>
        <Screen isResultLive={false} />
      </Provider>
    );

    expect(screen.queryByRole('status')).toBeNull();
    expect(document.querySelector('.e-screen__result')).toHaveTextContent(/^0$/);
  });

  it('shows what it is given for its corner first, and nothing without it', () => {
    const { container, rerender } = render(
      <Provider store={setupStore()}>
        <Screen corner={<span className="corner">Sarah</span>} />
      </Provider>
    );

    expect(container.querySelector('.e-screen')?.firstElementChild).toHaveTextContent('Sarah');

    rerender(
      <Provider store={setupStore()}>
        <Screen corner={undefined} />
      </Provider>
    );

    expect(container.querySelector('.corner')).toBeNull();
  });

  it('shows the pending operator apart, in magenta', () => {
    const { expression } = renderScreen('48 *');

    expect(expression).toHaveTextContent('48 ×');
    expect(expression?.querySelector('.op')).toHaveTextContent(/^×$/);
  });

  it('holds the whole expression in one text, which a long expression cuts at its start', () => {
    const { expression } = renderScreen('48 * 3 +');
    const text = expression?.querySelector('bdi');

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

describe('Screen, copy of the result', () => {
  it('copies the result as a spreadsheet reads it back, on a click (Q45)', async () => {
    const { copyButton, writeText } = renderScreen('1000.5 + 250.25 =');

    await userEvent.click(copyButton!);

    expect(writeText).toHaveBeenCalledWith('1250,75');
  });

  it('keeps the live region out of the button, which bears its own name', () => {
    const { copyButton, result } = renderScreen('6 * 25 =');

    expect(copyButton).toHaveAttribute('title', 'Copier le résultat');
    expect(copyButton).toBeEmptyDOMElement();
    expect(copyButton?.contains(result)).toBe(false);
    expect(result.parentElement).toBe(copyButton?.parentElement);
  });

  it('gives the focus back to the page after a click with a pointer', async () => {
    const { copyButton } = renderScreen('150');

    await userEvent.click(copyButton!);

    expect(copyButton).not.toHaveFocus();
  });

  it('keeps the focus after a press from the keyboard, and copies again on Enter', async () => {
    const user = userEvent.setup();
    const { copyButton, writeText } = renderScreen('150');

    copyButton?.focus();
    await user.keyboard('{Enter}');

    expect(copyButton).toHaveFocus();
    expect(writeText).toHaveBeenCalledWith('150');
  });

  it('copies from the point of the click, and from the keyboard without one', () => {
    const store = setupStore();
    const dispatch = vi.spyOn(store, 'dispatch');

    render(
      <Provider store={store}>
        <Screen />
      </Provider>
    );
    const copyButton = screen.getByRole('button', { name: 'Copier le résultat' });

    fireEvent.click(copyButton, { detail: 1, clientX: 300, clientY: 120 });
    fireEvent.click(copyButton, { detail: 0 });

    expect(dispatch).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ payload: { x: 300, y: 120 } })
    );
    expect(dispatch).toHaveBeenNthCalledWith(2, expect.objectContaining({ payload: undefined }));
  });

  it('offers no copy during an error', () => {
    const { copyButton } = renderScreen('6 / 0 =');

    expect(copyButton).toBeNull();
  });

  it('gives the focus to = when an error takes the button away while it holds it', () => {
    const equalsKey = addEqualsKey();
    const { copyButton, store } = renderScreen('6 / 0');

    copyButton?.focus();
    act(() => {
      store.dispatch(pressEquals());
    });

    expect(screen.queryByRole('button', { name: 'Copier le résultat' })).toBeNull();
    expect(equalsKey).toHaveFocus();
  });

  it('leaves the focus where it is when an error takes the button away without it', () => {
    const equalsKey = addEqualsKey();
    const { store } = renderScreen('6 / 0');
    const otherKey = document.body.appendChild(document.createElement('button'));

    otherKey.focus();
    act(() => {
      store.dispatch(pressEquals());
    });

    expect(otherKey).toHaveFocus();
    expect(equalsKey).not.toHaveFocus();
  });

  it('keeps the focus on the button while the result changes', () => {
    addEqualsKey();
    const { copyButton, store } = renderScreen('6 * 2');

    copyButton?.focus();
    act(() => {
      store.dispatch(pressEquals());
    });

    expect(copyButton).toHaveFocus();
  });
});
