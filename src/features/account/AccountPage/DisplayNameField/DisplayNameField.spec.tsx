import { act, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';

import { renderWithStore } from '../../../../app/testUtils';
import { displayNameChanged, sessionChecked } from '../../accountSlice';
import { stubAcceptingWorker, TEST_USER } from '../../testUtils';
import { DisplayNameField } from './DisplayNameField';

const LABEL = 'Prénom affiché dans les sessions';

/** A first name of 35 characters, which « Mon compte » kept before it took 30 at most (#310). */
const OLD_LONG_NAME = 'Marie-Bernadette Anne-Charlotte Lou';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Parameters of {@link renderField}. */
interface RenderFieldParams {
  /** The first name the Worker keeps. */
  displayName?: string;
}

/** Renders the field of a signed-in user. */
const renderField = ({ displayName = 'Adam' }: RenderFieldParams = {}) => {
  const rendered = renderWithStore({ ui: <DisplayNameField displayName={displayName} /> });

  act(() => {
    rendered.store.dispatch(sessionChecked(TEST_USER));
  });

  return { ...rendered, field: screen.getByRole('textbox', { name: LABEL }) };
};

describe('DisplayNameField', () => {
  it('shows the first name of the sessions, 30 characters at most, as a session', () => {
    const { field } = renderField();

    expect(field).toHaveValue('Adam');
    expect(field).toHaveAttribute('maxlength', '30');
    expect(field).toHaveAttribute('autocomplete', 'given-name');
  });

  it('keeps a first name longer than 30 characters whole while it is left untouched', async () => {
    const send = stubAcceptingWorker();
    const { field, user } = renderField({ displayName: OLD_LONG_NAME });

    await user.click(field);
    await user.tab();

    expect(field).toHaveValue(OLD_LONG_NAME);
    expect(send).not.toHaveBeenCalled();
  });

  it('cuts a first name longer than 30 characters to 30 once it is changed', async () => {
    const send = stubAcceptingWorker();
    const { field, user } = renderField({ displayName: OLD_LONG_NAME });

    await user.type(field, '{Backspace}');
    await user.tab();

    expect(field).toHaveValue('Marie-Bernadette Anne-Charlott');
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        '/api/auth/update-user',
        expect.objectContaining({
          body: JSON.stringify({ displayName: 'Marie-Bernadette Anne-Charlott' })
        })
      )
    );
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
