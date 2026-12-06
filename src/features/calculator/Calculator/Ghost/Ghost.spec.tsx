import { act, render } from '@testing-library/react';
import { Provider } from 'react-redux';

import { setupStore } from '../../../../app/store';
import { pressDecimalPoint, pressDigit, pressToggleSign } from '../../calculatorSlice';
import { Ghost } from './Ghost';

const renderGhost = () => {
  const store = setupStore();
  const { container } = render(
    <Provider store={store}>
      <Ghost />
    </Provider>
  );

  return { container, store };
};

describe('Ghost', () => {
  it('renders nothing while the screen shows 0', () => {
    const { container } = renderGhost();

    expect(container).toBeEmptyDOMElement();
  });

  it('repeats the result in French, hidden from screen readers', () => {
    const { container, store } = renderGhost();

    act(() => {
      store.dispatch(pressDigit('2'));
      store.dispatch(pressDecimalPoint());
      store.dispatch(pressDigit('5'));
      store.dispatch(pressToggleSign());
    });

    const layer = container.firstElementChild;

    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(layer?.querySelector('.e-ghost')?.textContent).toBe('\u22122,5');
  });

  it('renders nothing beyond 5 characters', () => {
    const { container, store } = renderGhost();

    act(() => {
      '123456'.split('').forEach(digit => store.dispatch(pressDigit(digit)));
    });

    expect(container).toBeEmptyDOMElement();
  });
});
