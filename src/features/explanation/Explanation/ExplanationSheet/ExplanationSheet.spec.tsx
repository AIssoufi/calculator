import { act, fireEvent, screen } from '@testing-library/react';

import { renderWithStore } from '../../../../app/testUtils';
import { MOUSE_POINTER_ID } from '../../../../utils/sheetDrag/testUtils';
import { openExplanation, selectExplanation } from '../../../history/viewSlice';
import { showToast } from '../../../toast/toastSlice';
import { EXPLANATION_BUTTON_CLASS } from '../../constants';
import { ExplanationSheet } from './ExplanationSheet';

/** Height of the sheet in the tests, which jsdom does not lay out. */
const SHEET_HEIGHT = 400;

/** Top of the sheet in the tests, below the scrim. */
const SHEET_TOP = 444;

/** Renders the sheet of an open explanation after the button of the screen. */
const renderSheet = () => {
  const opener = document.createElement('button');
  opener.className = EXPLANATION_BUTTON_CLASS;
  document.body.append(opener);
  const rendered = renderWithStore({ ui: <ExplanationSheet /> });
  const sheet = screen.getByRole('dialog', { name: 'De gauche à droite' });
  vi.spyOn(sheet, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 0, y: SHEET_TOP, width: 390, height: SHEET_HEIGHT })
  );
  act(() => {
    rendered.store.dispatch(openExplanation({ terms: [], takesFocus: true }));
  });
  const isOpen = () => selectExplanation(rendered.store.getState()) !== null;

  return { ...rendered, sheet, opener, isOpen };
};

describe('ExplanationSheet', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('opens as a modal dialog named by its title, with the focus on « Fermer »', () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    const { sheet } = renderSheet();

    expect(showModal).toHaveBeenCalledOnce();
    expect(sheet).toHaveAttribute('open');
    expect(sheet.querySelector('.e-sheet__handle')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
  });

  it('closes with « Fermer », then gives the focus back to the button of the screen', async () => {
    const { user, opener, isOpen, unmount } = renderSheet();

    await user.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(isOpen()).toBe(false);

    unmount();

    expect(opener).toHaveFocus();
  });

  it('closes with Escape, which the browser sends as a cancel', () => {
    const { sheet, isOpen } = renderSheet();
    const cancel = new Event('cancel', { cancelable: true });

    act(() => {
      sheet.dispatchEvent(cancel);
    });

    expect(cancel.defaultPrevented).toBe(true);
    expect(isOpen()).toBe(false);
  });

  it('closes on a press on the scrim, above the sheet, and not on the sheet', () => {
    const { sheet, isOpen } = renderSheet();

    fireEvent.click(sheet, { clientY: SHEET_TOP + 10 });

    expect(isOpen()).toBe(true);

    fireEvent.click(sheet, { clientY: SHEET_TOP - 10 });

    expect(isOpen()).toBe(false);
  });

  it('closes on a drag downwards from its title', () => {
    const { sheet, isOpen } = renderSheet();
    const start = SHEET_TOP + 20;

    fireEvent.pointerDown(screen.getByRole('heading', { level: 2 }), {
      pointerId: MOUSE_POINTER_ID,
      button: 0,
      clientY: start
    });
    fireEvent.pointerMove(sheet, { clientY: start + SHEET_HEIGHT / 2 });
    fireEvent.pointerUp(sheet);

    expect(isOpen()).toBe(false);
  });

  it('shows a toast above it', () => {
    const { store, sheet } = renderSheet();

    act(() => {
      store.dispatch(showToast({ message: 'Copié' }));
    });

    expect(sheet).toContainElement(screen.getByText('Copié'));
  });
});
