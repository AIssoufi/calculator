import { render, screen, within } from '@testing-library/react';

import { getHistoryEntries } from '../../utils';
import { DemoHistory } from './DemoHistory';

describe('DemoHistory', () => {
  it('says that nothing is calculated yet, by default', () => {
    render(<DemoHistory />);

    expect(screen.getByText('Historique de la session')).toBeInTheDocument();
    expect(screen.getByText("Aucun calcul pour l'instant")).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('tells who made each calculation, the newest first', () => {
    render(<DemoHistory entries={getHistoryEntries({ momentIndex: 3, step: 0 })} />);

    const rows = screen.getAllByRole('listitem');

    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('H84 ÷ 414:37= 21');
    expect(rows[1]).toHaveTextContent('P48 + 3614:36= 84');
    expect(within(rows[0] as HTMLElement).getByText('H')).toHaveClass('is-peer-2');
  });

  it('is a panel beside the calculator, or a block in place of the keys', () => {
    const { container, rerender } = render(<DemoHistory isPanel />);

    expect(container.firstChild).toHaveClass('history-panel');
    expect(container.firstChild).not.toHaveClass('is-highlighted');

    rerender(<DemoHistory isHighlighted />);

    expect(container.firstChild).toHaveClass('demo-history--inline', 'is-highlighted');
    expect(container.firstChild).not.toHaveClass('history-panel');
  });
});
