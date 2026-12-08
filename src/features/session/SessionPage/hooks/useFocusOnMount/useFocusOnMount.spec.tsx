import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useFocusOnMount } from './useFocusOnMount';

/** A heading that takes the focus once rendered. */
function FocusedHeading({ isShown = true }: { isShown?: boolean }) {
  const ref = useFocusOnMount<HTMLHeadingElement>();

  return isShown ? (
    <h1 ref={ref} tabIndex={-1}>
      Titre
    </h1>
  ) : null;
}

describe('useFocusOnMount', () => {
  it('moves the focus to the element once rendered', () => {
    render(<FocusedHeading />);

    expect(screen.getByRole('heading', { name: 'Titre' })).toHaveFocus();
  });

  it('keeps the focus where it is when no element takes the ref', () => {
    render(<FocusedHeading isShown={false} />);

    expect(document.body).toHaveFocus();
  });

  it('does not take the focus back on the next render', () => {
    const { rerender } = render(
      <>
        <FocusedHeading />
        <button type="button">Après</button>
      </>
    );
    const button = screen.getByRole('button', { name: 'Après' });

    button.focus();
    rerender(
      <>
        <FocusedHeading />
        <button type="button">Après</button>
      </>
    );

    expect(button).toHaveFocus();
  });
});
