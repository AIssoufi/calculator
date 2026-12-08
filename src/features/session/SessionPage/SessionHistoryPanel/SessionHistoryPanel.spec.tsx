import { screen, within } from '@testing-library/react';

import { renderWithStore } from '../../../../app/testUtils';
import { createTestEntry, TEST_NOW } from '../../../history/testUtils';
import { HOST, OWN } from '../../client/testUtils';
import { SessionHistoryPanel } from './SessionHistoryPanel';

/** Sarah, who pressed `=` for a calculation of the session. */
const SARAH = { initial: 'S', color: 'peer-1', isSelf: false } as const;

/** The panel, by its landmark. */
const getPanel = () => screen.getByRole('complementary', { name: 'Historique de la session' });

describe('SessionHistoryPanel', () => {
  it('renders an empty panel with no props, without throwing', () => {
    renderWithStore({ ui: <SessionHistoryPanel /> });

    expect(
      within(getPanel()).getByRole('heading', { level: 2, name: 'Historique de la session' })
    ).toBeInTheDocument();
    expect(within(getPanel()).getByText('Synchronisé')).toHaveClass('e-pill', 'e-pill--live');
    expect(within(getPanel()).getByText("Aucun calcul pour l'instant")).toBeInTheDocument();
  });

  it('lists the calculations of the session made since the arrival, in one list', () => {
    const entries = [
      createTestEntry({ author: SARAH, createdAt: TEST_NOW + 1, note: 'Loyer' }),
      createTestEntry({ createdAt: TEST_NOW + 1, note: 'Seul' }),
      createTestEntry({ author: SARAH, createdAt: TEST_NOW - 1, note: 'Avant' })
    ];

    renderWithStore({ ui: <SessionHistoryPanel joinedAt={TEST_NOW} />, entries });

    const rows = within(getPanel()).getAllByRole('listitem');

    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent('Loyer');
    expect(within(getPanel()).queryByRole('heading', { level: 3 })).toBeNull();
    expect(within(getPanel()).queryByRole('searchbox')).toBeNull();
  });

  it.each([
    ['reconnecting', 'Synchronisation…', 'e-pill--sync'],
    ['lost', 'Hors ligne', 'e-pill--offline']
  ] as const)('tells a connection %s in its pill', (connection, label, className) => {
    renderWithStore({ ui: <SessionHistoryPanel connection={connection} /> });

    expect(within(getPanel()).getByText(label)).toHaveClass('e-pill', className);
  });

  it('reminds the host of the initials and of what Inviter changes', () => {
    renderWithStore({
      ui: <SessionHistoryPanel participants={[HOST, OWN]} you={HOST.id} guestRole="watch" />
    });

    expect(getPanel().querySelector('.history__footer')).toHaveTextContent(
      "Chaque calcul garde l'initiale de la personne qui a tapé =. Les invités peuvent " +
        'regarder ; vous pouvez les laisser calculer depuis Inviter.'
    );
  });

  it('tells a guest who chose what the guests may do', () => {
    renderWithStore({
      ui: <SessionHistoryPanel participants={[HOST, OWN]} you={OWN.id} guestRole="calculate" />
    });

    expect(getPanel().querySelector('.history__footer')).toHaveTextContent(
      "Les invités peuvent calculer, au choix d'Adam."
    );
  });

  it('gives the focus to its heading once its last row is deleted', async () => {
    const entries = [createTestEntry({ author: SARAH, createdAt: TEST_NOW })];
    const { user } = renderWithStore({
      ui: <SessionHistoryPanel joinedAt={TEST_NOW} />,
      entries
    });

    await user.click(within(getPanel()).getByRole('button', { expanded: false }));
    await user.click(within(getPanel()).getByRole('button', { name: 'Supprimer le calcul' }));

    expect(within(getPanel()).getByRole('heading', { level: 2 })).toHaveFocus();
    expect(within(getPanel()).getByText("Aucun calcul pour l'instant")).toBeInTheDocument();
  });
});
