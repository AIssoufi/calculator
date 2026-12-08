import { act, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';

import { setupStore } from '../../../app/store';
import { pressDigit } from '../calculatorSlice';
import Calculator from './Calculator';

const renderCalculator = () => {
  const store = setupStore();
  const { container } = render(
    <Provider store={store}>
      <Calculator />
    </Provider>
  );
  return { container, store };
};

const getBody = () => screen.getByRole('region', { name: 'Calculatrice' });

describe('Calculator', () => {
  it('renders its body, a region named Calculatrice, as the only child of the main landmark', () => {
    renderCalculator();
    const main = screen.getByRole('main');

    expect(main.children).toHaveLength(1);
    expect(main.firstElementChild).toBe(getBody());
  });

  it('renders the screen above the keypad, inside the body', () => {
    renderCalculator();
    const result = within(getBody()).getByRole('status');
    const [copyButton, ...keys] = within(getBody()).getAllByRole('button');

    expect(copyButton).toHaveAccessibleName('Copier le résultat');
    expect(keys).toHaveLength(19);
    expect(result.compareDocumentPosition(keys[0])).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('renders the ghost digit outside the main landmark, before it', () => {
    const { container, store } = renderCalculator();

    act(() => {
      store.dispatch(pressDigit('7'));
    });

    const ghost = container.querySelector('.ghost');
    const main = screen.getByRole('main');

    expect(ghost).toHaveTextContent(/^7$/);
    expect(main).not.toContainElement(ghost as HTMLElement);
    expect(ghost?.nextElementSibling).toBe(main);
  });

  it('draws its overlay over the body, after the keypad, and its corner in the screen', () => {
    render(
      <Provider store={setupStore()}>
        <Calculator
          overlay={<div className="overlay" />}
          screenCorner={<span className="corner">Sarah</span>}
        />
      </Provider>
    );

    expect(getBody().lastElementChild).toHaveClass('overlay');
    expect(getBody().querySelector('.e-screen > .corner')).toHaveTextContent('Sarah');
  });
});
