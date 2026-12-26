import { act, screen } from '@testing-library/react';

import { renderWithStore } from '../../../../app/testUtils';
import { pressDigit, pressOperator } from '../../../calculator/calculatorSlice';
import { prepareExplanationButton } from '../../../explanation/testUtils';
import { createFakeController } from '../../client/testUtils';
import type { KeyLight } from '../../client/types';
import { SessionCalculatorPage } from './SessionCalculatorPage';

/** The light of a key that Sarah pressed, on a phone. */
const SARAH: KeyLight = { type: 'peer', color: 'peer-1', initial: 'S' };

prepareExplanationButton();

/** Renders the page on the lights of a client that the test drives. */
const renderWithLights = () => {
  const { controller, showKeyLights } = createFakeController({ screen: 'solo' });

  return {
    ...renderWithStore({ ui: <SessionCalculatorPage keyLights={controller} /> }),
    controller,
    showKeyLights
  };
};

describe('SessionCalculatorPage', () => {
  it('renders the calculator, no key lit, without props', () => {
    const { container } = renderWithStore({ ui: <SessionCalculatorPage /> });

    expect(screen.getByRole('region', { name: 'Calculatrice' })).toBeInTheDocument();
    expect(container.querySelector('.is-peer, .is-refused')).toBeNull();
  });

  it('gives its other props to the page of the calculator', () => {
    renderWithStore({
      ui: <SessionCalculatorPage tools={<button type="button">Inviter</button>} />
    });

    expect(screen.getByRole('button', { name: 'Inviter' })).toBeInTheDocument();
  });

  it('lights the operator that a press arms, then shows it armed', () => {
    const { store, showKeyLights } = renderWithLights();
    const plus = screen.getByRole('button', { name: 'Plus' });

    act(() => {
      store.dispatch(pressDigit('4'));
      store.dispatch(pressOperator('+'));
      showKeyLights({ 'operator-+': SARAH });
    });

    expect(plus).toHaveClass('is-peer');
    expect(plus).toHaveAttribute('aria-pressed', 'true');

    act(() => showKeyLights({}));

    expect(plus).toHaveClass('e-key e-key--op is-armed', { exact: true });
    expect(plus).toHaveTextContent('+');
  });

  it('keeps the initial on the clear key while AC becomes C', () => {
    const { store, showKeyLights } = renderWithLights();

    act(() => showKeyLights({ clear: SARAH }));
    act(() => {
      store.dispatch(pressDigit('4'));
    });

    expect(screen.getByRole('button', { name: 'C, effacer la saisie' })).toHaveTextContent('CS');
  });

  it('follows the lights no more once it is gone', () => {
    const { controller, showKeyLights, unmount } = renderWithLights();
    const getKeyLights = vi.spyOn(controller, 'getKeyLights');

    unmount();
    showKeyLights({ clear: SARAH });

    expect(getKeyLights).not.toHaveBeenCalled();
  });
});
