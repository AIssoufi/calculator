import { screen, within } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { createTestEntry } from '../testUtils';
import { HistoryPanel } from './HistoryPanel';

describe('HistoryPanel', () => {
  it('renders a complementary landmark named « Historique » at once', () => {
    renderWithStore({ ui: <HistoryPanel /> });

    expect(screen.getByRole('complementary', { name: 'Historique' })).toBeInTheDocument();
  });

  it('shows the history once its content loads, without « Fermer »', async () => {
    renderWithStore({ ui: <HistoryPanel />, entries: [createTestEntry({ note: 'Loyer' })] });
    const panel = screen.getByRole('complementary', { name: 'Historique' });

    expect(
      await within(panel).findByRole('heading', { level: 2, name: 'Historique 1' })
    ).toBeInTheDocument();
    expect(within(panel).getByText('Loyer')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Fermer' })).toBeNull();
  });
});
