import { screen } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { SignInButton } from './SignInButton';

describe('SignInButton', () => {
  it('opens the sign-in dialog, without a refusal banner', async () => {
    const { store, user } = renderWithStore({ ui: <SignInButton /> });
    const button = screen.getByRole('button', { name: 'Se connecter' });

    await user.click(button);

    expect(store.getState().account.signIn).toEqual({
      isOpen: true,
      failedProvider: null,
      pendingProvider: null,
      returnsToAccount: false
    });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveClass('e-chip');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
