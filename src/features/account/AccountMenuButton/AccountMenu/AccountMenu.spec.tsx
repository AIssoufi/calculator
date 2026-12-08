import { screen } from '@testing-library/react';

import { renderWithStore } from '../../../../app/testUtils';
import { TEST_USER } from '../../testUtils';
import { AccountMenu } from './AccountMenu';

describe('AccountMenu', () => {
  it('renders nothing without a user', () => {
    const { container } = renderWithStore({ ui: <AccountMenu /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('heads its items with the name, the e-mail address and the service of the session', () => {
    renderWithStore({ ui: <AccountMenu user={TEST_USER} /> });

    expect(screen.getByText('Adam Issoufi')).toBeInTheDocument();
    expect(screen.getByText('adam@issoufi.fr · connecté avec Google')).toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')[0]).toHaveFocus();
  });

  it('opens on its last item, and closes without a button to give the focus to', async () => {
    const { user } = renderWithStore({ ui: <AccountMenu user={TEST_USER} initialFocus="last" /> });

    expect(screen.getByRole('menuitem', { name: 'Se déconnecter' })).toHaveFocus();
    await user.keyboard('{Escape}');

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('says the e-mail address alone when the session does not say its service', () => {
    renderWithStore({ ui: <AccountMenu user={{ ...TEST_USER, provider: null }} /> });

    expect(screen.getByText('adam@issoufi.fr')).toBeInTheDocument();
  });
});
