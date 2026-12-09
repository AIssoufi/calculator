import { screen, within } from '@testing-library/react';

import { renderWithStore } from '../../../../app/testUtils';
import { createTestEntry, TEST_NOW } from '../../../history/testUtils';
import { buildParticipant, HOST, OWN, PEER_ID } from '../../client/testUtils';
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
    // The header of the page tells the connection (decision of #294).
    expect(getPanel().querySelector('.e-pill')).toBeNull();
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

  it('reminds the host of the initials and of what their only guest may do', () => {
    renderWithStore({
      ui: <SessionHistoryPanel participants={[HOST, OWN]} you={HOST.id} guestRole="watch" />
    });

    expect(getPanel().querySelector('.history__footer')).toHaveTextContent(
      "Chaque calcul garde l'initiale de la personne qui a tapé =. Karim peut regarder ; " +
        'vous pouvez changer ses droits depuis Inviter.'
    );
  });

  it('tells the host what several guests may do', () => {
    const lea = buildParticipant({ id: PEER_ID, name: 'Léa', color: 'peer-1' });

    renderWithStore({
      ui: <SessionHistoryPanel participants={[HOST, lea, OWN]} you={HOST.id} />
    });

    expect(getPanel().querySelector('.history__footer')).toHaveTextContent(
      'Les invités peuvent calculer ; vous pouvez changer leurs droits depuis Inviter.'
    );
  });

  it('tells a guest who chooses what the guests may do', () => {
    renderWithStore({
      ui: <SessionHistoryPanel participants={[HOST, OWN]} you={OWN.id} guestRole="watch" />
    });

    expect(getPanel().querySelector('.history__footer')).toHaveTextContent(
      "Chaque calcul garde l'initiale de la personne qui a tapé =. Adam choisit qui peut calculer."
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
