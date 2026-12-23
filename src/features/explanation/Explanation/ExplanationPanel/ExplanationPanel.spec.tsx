import { act, screen } from '@testing-library/react';

import { useAppSelector } from '../../../../app/hooks';
import { renderWithStore } from '../../../../app/testUtils';
import { HISTORY_PANEL_CLASS } from '../../../history/constants';
import { openExplanation, selectExplanation } from '../../../history/viewSlice';
import { EXPLANATION_BUTTON_CLASS } from '../../constants';
import { ExplanationPanel } from './ExplanationPanel';

/** Renders the panel once it is open, as `Explanation` does, beside the button of the screen. */
function OpenPanel() {
  const explanation = useAppSelector(selectExplanation);

  return (
    <>
      <button type="button" className={EXPLANATION_BUTTON_CLASS}>
        Calcul de gauche à droite
      </button>
      {explanation && <ExplanationPanel explanation={explanation} />}
    </>
  );
}

/** Opens the panel with the keyboard, or with a pointer, which leaves the focus to the page. */
const renderPanel = ({ takesFocus }: { takesFocus: boolean }) => {
  const rendered = renderWithStore({ ui: <OpenPanel /> });
  const open = () => {
    act(() => {
      rendered.store.dispatch(openExplanation({ terms: [], takesFocus }));
    });
  };
  open();

  return { ...rendered, open };
};

describe('ExplanationPanel', () => {
  it('is a region of the page named by its title, which leaves the focus alone without a prop', () => {
    renderWithStore({ ui: <ExplanationPanel /> });

    expect(screen.getByRole('complementary', { name: 'De gauche à droite' })).toHaveClass(
      HISTORY_PANEL_CLASS
    );
    expect(document.body).toHaveFocus();
  });

  it('gives the focus to « Fermer », then back to the button, with the keyboard', async () => {
    const { user } = renderPanel({ takesFocus: true });

    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.getByRole('button', { name: 'Calcul de gauche à droite' })).toHaveFocus();
  });

  it('takes the focus again once opened again', () => {
    const { open } = renderPanel({ takesFocus: true });
    screen.getByRole('button', { name: 'Calcul de gauche à droite' }).focus();

    open();

    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
  });

  it('leaves the focus to the page with a pointer, so that Enter stays =', async () => {
    const { user } = renderPanel({ takesFocus: false });

    expect(document.body).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(screen.queryByRole('complementary')).toBeNull();
    expect(document.body).toHaveFocus();
  });
});
