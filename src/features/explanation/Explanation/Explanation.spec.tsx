import { act, screen } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { closeExplanation, openExplanation } from '../../history/viewSlice';
import { Explanation } from './Explanation';

/** Title of the explanation opened at rest. */
const TITLE = 'De gauche à droite';

describe('Explanation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows nothing until it opens', () => {
    const { container } = renderWithStore({ ui: <Explanation /> });

    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    { place: 'a region beside the calculator', isWide: true, role: 'complementary' },
    { place: 'a dialog elsewhere', isWide: false, role: 'dialog' }
  ])('shows in $place, until it closes', ({ isWide, role }) => {
    stubMatchMedia(isWide);
    const { container, store } = renderWithStore({ ui: <Explanation /> });

    act(() => {
      store.dispatch(openExplanation({ terms: [], takesFocus: true }));
    });

    expect(screen.getByRole(role, { name: TITLE })).toBeInTheDocument();
    expect(container.children).toHaveLength(1);

    act(() => {
      store.dispatch(closeExplanation());
    });

    expect(container).toBeEmptyDOMElement();
  });
});
