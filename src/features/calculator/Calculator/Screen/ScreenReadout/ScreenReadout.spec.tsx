import { render, screen } from '@testing-library/react';

import calculatorReducer, { pressDigit, pressOperator } from '../../../calculatorSlice';
import { ScreenReadout } from './ScreenReadout';

/** The state of the calculator once `48 +` is typed. */
const PENDING_STATE = [pressDigit('4'), pressDigit('8'), pressOperator('+')].reduce(
  calculatorReducer,
  calculatorReducer(undefined, { type: '@@init' })
);

describe('ScreenReadout', () => {
  it('shows 0 and no expression without props', () => {
    const { container } = render(<ScreenReadout />);

    expect(screen.getByText('0')).toBeInTheDocument();
    expect(container.querySelector('.e-screen__expr')).toBeEmptyDOMElement();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the expression, its pending operator apart, and the result in French', () => {
    const { container } = render(
      <ScreenReadout displayValue="1250.5" expression={PENDING_STATE.expression} isResultLive />
    );

    expect(container.querySelector('.e-screen__expr')).toHaveTextContent('48 +');
    expect(container.querySelector('.op')).toHaveTextContent('+');
    expect(screen.getByRole('status')).toHaveTextContent(/^1\s250,5$/);
  });

  it('turns red during an error', () => {
    const { container } = render(<ScreenReadout displayValue="Erreur" hasError />);

    expect(container.querySelector('.e-screen')).toHaveClass('is-error');
  });

  it('places its corner, its tool and its children around the result', () => {
    render(
      <ScreenReadout corner={<i>coin</i>} resultTool={<button type="button">Copier</button>}>
        <p>note</p>
      </ScreenReadout>
    );

    expect(screen.getByText('coin')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copier' }).parentElement).toContainElement(
      screen.getByText('0')
    );
    expect(screen.getByText('note')).toBeInTheDocument();
  });
});
