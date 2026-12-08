import { act, screen } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { sessionCheckStarted, sessionChecked } from '../accountSlice';
import { TEST_USER } from '../testUtils';
import { AccountEntry } from './AccountEntry';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AccountEntry', () => {
  it('shows « Se connecter » to a visitor', () => {
    renderWithStore({ ui: <AccountEntry /> });

    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeInTheDocument();
  });

  it('shows nothing while the app asks the Worker for the session', () => {
    const { store, container } = renderWithStore({ ui: <AccountEntry /> });

    act(() => {
      store.dispatch(sessionCheckStarted());
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the avatar, loaded on demand, once the user signed in', async () => {
    const { store } = renderWithStore({ ui: <AccountEntry /> });

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(
      await screen.findByRole('button', { name: "Compte d'Adam Issoufi" })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Se connecter' })).toBeNull();
  });

  it('leaves both to the history sheet on a phone (M12)', () => {
    stubMatchMedia(true);
    const { store, container } = renderWithStore({ ui: <AccountEntry /> });

    expect(container).toBeEmptyDOMElement();

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(container).toBeEmptyDOMElement();
  });
});
