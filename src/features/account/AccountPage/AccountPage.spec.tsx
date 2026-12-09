import { act, screen, waitFor } from '@testing-library/react';

import { createTestPage, renderWithStore } from '../../../app/testUtils';
import { sessionChecked } from '../accountSlice';
import { stubAcceptingWorker, TEST_USER } from '../testUtils';
import { AccountPage } from './AccountPage';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Renders « Mon compte » at /compte, for a signed-in user. */
const renderPage = () => {
  const rendered = renderWithStore({ ui: <AccountPage />, page: createTestPage('/compte') });

  act(() => {
    rendered.store.dispatch(sessionChecked(TEST_USER));
  });

  return rendered;
};

describe('AccountPage', () => {
  it('renders nothing until the Worker says who signed in, the tab named already', () => {
    const { container, unmount } = renderWithStore({ ui: <AccountPage /> });

    expect(container).toBeEmptyDOMElement();
    expect(document.title).toBe('Mon compte | Calculatrice');

    unmount();
    expect(document.title).not.toBe('Mon compte | Calculatrice');
  });

  it('names the page after the user, with the address and the service of the session', () => {
    renderPage();
    const page = screen.getByRole('main', { name: 'Adam Issoufi' });

    expect(screen.getByRole('heading', { level: 1, name: 'Adam Issoufi' })).toBeInTheDocument();
    expect(page).toHaveTextContent('adam@issoufi.fr · connecté avec Google');
    expect(page.querySelector('.e-avatar')).toHaveTextContent('A');
  });

  it('leads back to the calculator', () => {
    renderPage();

    expect(screen.getByRole('link', { name: 'Retour à la calculatrice' })).toHaveAttribute(
      'href',
      '/'
    );
  });

  it('holds the first name of the sessions, the sign-out and the deletion, in this order', () => {
    renderPage();
    const field = screen.getByRole('textbox', { name: 'Prénom affiché dans les sessions' });
    const signOut = screen.getByRole('button', { name: 'Se déconnecter' });
    const deletion = screen.getByRole('button', { name: 'Supprimer mon compte' });

    expect(field).toHaveValue('Adam');
    expect(field.compareDocumentPosition(signOut)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(signOut.compareDocumentPosition(deletion)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('offers the export of the history above « Se déconnecter »', () => {
    renderPage();

    const exportLink = screen.getByRole('link', { name: 'Exporter mon historique (CSV)' });
    const signOut = screen.getByRole('button', { name: 'Se déconnecter' });

    expect(exportLink.compareDocumentPosition(signOut)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('shows nothing yet of the sync of the settings, which comes later in T11b', () => {
    renderPage();

    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByText(/Synchronis/)).toBeNull();
  });

  it('signs out, then leaves for the calculator', async () => {
    stubAcceptingWorker();
    const { user, page, store } = renderPage();

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => expect(page.assign).toHaveBeenCalledWith('/'));
    expect(store.getState().account.status).toBe('signedOut');
  });
});
