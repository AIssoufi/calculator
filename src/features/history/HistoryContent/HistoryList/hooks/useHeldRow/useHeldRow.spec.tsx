import { act, fireEvent, render, screen } from '@testing-library/react';

import { useHeldRow } from './useHeldRow';

/** A list of two rows, which shows the row held open, as the history does. */
function TestList() {
  const { heldId, holdFocusedRow } = useHeldRow();

  return (
    <div data-testid="list" data-held={heldId ?? ''} onPointerDown={holdFocusedRow}>
      {['upper', 'lower'].map(id => (
        <div key={id} data-entry-id={id}>
          <button type="button">{id}</button>
          <div className="e-hist-item__actions" />
        </div>
      ))}
    </div>
  );
}

/** Renders the list, and gives it with the button of each row. */
const setup = () => {
  render(
    <>
      <TestList />
      <button type="button">Ailleurs</button>
    </>
  );

  return {
    list: screen.getByTestId('list'),
    upper: screen.getByRole('button', { name: 'upper' }),
    lower: screen.getByRole('button', { name: 'lower' }),
    elsewhere: screen.getByRole('button', { name: 'Ailleurs' })
  };
};

describe('useHeldRow', () => {
  it('holds the focused row open from a press in the list until the click that ends it', () => {
    const { list, upper, lower } = setup();
    upper.focus();

    fireEvent.pointerDown(lower);

    expect(list).toHaveAttribute('data-held', 'upper');

    act(() => {
      lower.click();
    });

    expect(list).toHaveAttribute('data-held', '');
  });

  it('releases the row once the press is cancelled, as by a scroll', () => {
    const { list, upper, lower } = setup();
    upper.focus();

    fireEvent.pointerDown(lower);
    fireEvent.pointerCancel(document);

    expect(list).toHaveAttribute('data-held', '');
  });

  it('holds nothing while the focus is outside the list', () => {
    const { list, lower, elsewhere } = setup();
    elsewhere.focus();

    fireEvent.pointerDown(lower);

    expect(list).toHaveAttribute('data-held', '');
  });

  it('stops listening to the page once released', () => {
    const removeListener = vi.spyOn(document, 'removeEventListener');
    const { upper, lower } = setup();
    upper.focus();

    fireEvent.pointerDown(lower);
    act(() => {
      lower.click();
    });

    expect(removeListener).toHaveBeenCalledWith('click', expect.any(Function));
    expect(removeListener).toHaveBeenCalledWith('pointercancel', expect.any(Function));
    removeListener.mockRestore();
  });
});
