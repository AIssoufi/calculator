import { act, screen } from '@testing-library/react';

import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { sessionChecked } from '../accountSlice';
import { TEST_USER } from '../testUtils';
import { AccountPageHost } from './AccountPageHost';

prepareLazyChunk(() => import('../AccountPage/AccountPage'));

describe('AccountPageHost', () => {
  it('loads « Mon compte » with the links of the footer, without the calculator', async () => {
    const { store } = renderWithStore({ ui: <AccountPageHost /> });

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(await screen.findByRole('main', { name: 'Adam Issoufi' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Présentation du projet (en anglais)' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Code source' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Par Issoufi Adam' })).toBeInTheDocument();
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Copier le résultat/ })).toBeNull();
  });
});
