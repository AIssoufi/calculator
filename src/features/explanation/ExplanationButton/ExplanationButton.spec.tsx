import { act, screen } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { KEY_IDS } from '../../calculator/constants';
import { toKeyActions } from '../../calculator/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { selectExplanation } from '../../history/viewSlice';
import { NO_BREAK_SPACE } from '../constants';
import { ExplanationButton } from './ExplanationButton';

/** Name of the button at rest. */
const REST_NAME = 'Calcul de gauche à droite';

/** Name of the button after a surprising `=`, and its text on a screen that has the room. */
const RESULT_NAME = `Pourquoi ce résultat${NO_BREAK_SPACE}?`;

/** Renders the button beside the key `=`, and gives what presses the keys of a calculation. */
const renderButton = () => {
  const rendered = renderWithStore({
    ui: (
      <>
        <ExplanationButton />
        <button type="button" data-key-id={KEY_IDS.equals}>
          =
        </button>
      </>
    )
  });
  const press = (keys: string) => {
    act(() => {
      toKeyActions(keys).forEach(rendered.store.dispatch);
    });
  };
  const getExplanation = () => selectExplanation(rendered.store.getState());

  return { ...rendered, press, getExplanation };
};

describe('ExplanationButton', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('tells the rule at rest, nothing while typing, then asks why after a surprising =', () => {
    const { press } = renderButton();

    expect(screen.getByRole('button', { name: REST_NAME })).toBeVisible();

    press('2+3*4');

    expect(screen.getAllByRole('button')).toHaveLength(1);

    press('=');

    expect(screen.getByRole('button', { name: RESULT_NAME })).toHaveTextContent(
      'Pourquoi ce résultat ?'
    );
  });

  it.each(['2+3=', '2*3+4=', '1/0=', '2+3*4=='])('shows nothing after %s', keys => {
    const { press } = renderButton();

    press(keys);

    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('is never announced when it appears', () => {
    const { container, press } = renderButton();

    press('2+3*4=');

    expect(container.querySelector('[aria-live], [role="status"], [role="alert"]')).toBeNull();
  });

  it('opens the sheet of the calculation, which takes the focus, on a phone', async () => {
    stubMatchMedia(false);
    const { store, user, press, getExplanation } = renderButton();
    press('2+3*4=');
    const button = screen.getByRole('button', { name: RESULT_NAME });

    expect(button).toHaveAttribute('aria-haspopup', 'dialog');

    await user.click(button);

    expect(getExplanation()).toEqual({
      terms: store.getState().calculator.expression.terms,
      takesFocus: true
    });
  });

  it('gives the focus back to the page beside the panel, once pressed with a pointer', async () => {
    stubMatchMedia(true);
    const { user, getExplanation } = renderButton();
    const button = screen.getByRole('button', { name: REST_NAME });

    expect(button).not.toHaveAttribute('aria-haspopup');

    await user.click(button);

    expect(getExplanation()).toEqual({ terms: [], takesFocus: false });
    expect(document.body).toHaveFocus();
  });

  it.each(['{Enter}', ' '])(
    'opens the panel with the key « %s », which takes the focus',
    async key => {
      stubMatchMedia(true);
      const { user, getExplanation } = renderButton();

      screen.getByRole('button', { name: REST_NAME }).focus();
      await user.keyboard(key);

      expect(getExplanation()).toMatchObject({ takesFocus: true });
    }
  );

  it('gives the focus it holds to = when a key makes it leave', () => {
    const { press } = renderButton();
    screen.getByRole('button', { name: REST_NAME }).focus();

    press('2');

    expect(screen.getByRole('button', { name: '=' })).toHaveFocus();
  });

  it('leaves the focus where it is when it leaves without it', () => {
    const { press } = renderButton();

    press('2');

    expect(document.body).toHaveFocus();
  });

  it('keeps the explanation while a calculation is typed, and closes it when the page leaves', async () => {
    stubMatchMedia(true);
    const { user, press, getExplanation, unmount } = renderButton();
    await user.click(screen.getByRole('button', { name: REST_NAME }));

    press('2+3');

    expect(getExplanation()).not.toBeNull();

    unmount();

    expect(getExplanation()).toBeNull();
  });

  it('closes the explanation when the window changes between the panel and the sheet', async () => {
    const query = stubMatchMedia(true);
    const { user, getExplanation } = renderButton();
    await user.click(screen.getByRole('button', { name: REST_NAME }));

    act(() => {
      query.change(false);
    });

    expect(getExplanation()).toBeNull();
  });
});
