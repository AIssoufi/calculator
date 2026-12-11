import { act, screen } from '@testing-library/react';

import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { signInClosed, signInOpened } from '../accountSlice';
import { SignInDialogHost } from './SignInDialogHost';

prepareLazyChunk(() => import('../SignInDialog/SignInDialog'));

describe('SignInDialogHost', () => {
  it('renders nothing while the dialog is closed', () => {
    const { container } = renderWithStore({ ui: <SignInDialogHost /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('loads the dialog once it opens, and removes it once it closes', async () => {
    const { store } = renderWithStore({ ui: <SignInDialogHost /> });

    act(() => {
      store.dispatch(signInOpened());
    });

    expect(await screen.findByRole('dialog', { name: 'Se connecter' })).toBeInTheDocument();

    act(() => {
      store.dispatch(signInClosed());
    });

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
