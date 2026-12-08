import { act, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';

import { renderWithStore } from '../../../../app/testUtils';
import { displayNameChanged, sessionChecked } from '../../accountSlice';
import { stubAcceptingWorker, TEST_USER } from '../../testUtils';
import { DisplayNameField } from './DisplayNameField';

const LABEL = 'Prénom affiché dans les sessions';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Renders the field of a signed-in user. */
const renderField = () => {
  const rendered = renderWithStore({ ui: <DisplayNameField displayName="Adam" /> });

  act(() => {
    rendered.store.dispatch(sessionChecked(TEST_USER));
  });

  return { ...rendered, field: screen.getByRole('textbox', { name: LABEL }) };
};

describe('DisplayNameField', () => {
  it('shows the first name of the sessions, 40 characters at most', () => {
    const { field } = renderField();

    expect(field).toHaveValue('Adam');
    expect(field).toHaveAttribute('maxlength', '40');
    expect(field).toHaveAttribute('autocomplete', 'given-name');
  });

  it('sends a new first name, cleaned, once the field is left', async () => {
    const send = stubAcceptingWorker();
    const { field, user, store } = renderField();

    await user.clear(field);
    await user.type(field, '  Jean   Paul ');
    await user.tab();

    expect(field).toHaveValue('Jean Paul');
    await waitFor(() => expect(store.getState().account.user?.displayName).toBe('Jean Paul'));
    expect(send).toHaveBeenCalledWith(
      '/api/auth/update-user',
      expect.objectContaining({ body: JSON.stringify({ displayName: 'Jean Paul' }) })
    );
  });

  it('sends a new first name with Enter', async () => {
    const send = stubAcceptingWorker();
    const { field, user } = renderField();

    await user.clear(field);
    await user.type(field, 'Grace{Enter}');

    await waitFor(() => expect(send).toHaveBeenCalledOnce());
  });

  it.each(['', '   ', 'Adam', ' Adam '])(
    'sends nothing for %j, and shows the first name again',
    async typed => {
      const send = stubAcceptingWorker();
      const { field, user } = renderField();

      await user.clear(field);

      if (typed !== '') {
        await user.type(field, typed);
      }

      await user.tab();

      expect(field).toHaveValue('Adam');
      expect(send).not.toHaveBeenCalled();
    }
  );

  it('shows a first name that the Worker kept after it rendered', () => {
    const { rerender, field, store } = renderField();

    act(() => {
      store.dispatch(displayNameChanged('Ada'));
    });
    rerender(
      <Provider store={store}>
        <DisplayNameField displayName="Ada" />
      </Provider>
    );

    expect(field).toHaveValue('Ada');
  });

  it('renders an empty field without props', () => {
    renderWithStore({ ui: <DisplayNameField /> });

    expect(screen.getByRole('textbox', { name: LABEL })).toHaveValue('');
  });
});
