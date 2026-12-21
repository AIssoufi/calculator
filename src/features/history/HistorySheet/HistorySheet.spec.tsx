import { act, fireEvent, screen } from '@testing-library/react';

import { useAppSelector } from '../../../app/hooks';
import { renderWithStore } from '../../../app/testUtils';
import { MOUSE_POINTER_ID } from '../../../utils/sheetDrag/testUtils';
import { showToast } from '../../toast/toastSlice';
import { HISTORY_BUTTON_CLASS } from '../constants';
import { createTestEntry } from '../testUtils';
import { editHistoryNote, openHistorySheet, selectIsSheetOpen } from '../viewSlice';
import { HistorySheet } from './HistorySheet';

/** Height of the sheet in the tests, which jsdom does not lay out. */
const SHEET_HEIGHT = 700;

/** Top of the sheet in the tests, below the scrim. */
const SHEET_TOP = 144;

/** Renders the sheet with an entry after a focused button, and waits for its content. */
const renderSheet = async () => {
  const opener = document.createElement('button');
  document.body.append(opener);
  opener.focus();
  const rendered = renderWithStore({ ui: <HistorySheet />, entries: [createTestEntry()] });
  const sheet = screen.getByRole('dialog', { name: 'Historique' });
  vi.spyOn(sheet, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 0, y: SHEET_TOP, width: 390, height: SHEET_HEIGHT })
  );
  act(() => {
    rendered.store.dispatch(openHistorySheet());
  });
  await screen.findByRole('button', { name: 'Fermer' });

  return { ...rendered, sheet, opener };
};

/** Renders the sheet once it is open, as `History` does. */
function OpenSheet() {
  const isOpen = useAppSelector(selectIsSheetOpen);

  return isOpen ? <HistorySheet /> : null;
}

describe('HistorySheet', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('opens as a modal dialog, with its handle hidden and the history inside', async () => {
    const { sheet } = await renderSheet();

    expect(sheet).toHaveAttribute('open');
    expect(sheet.querySelector('.e-sheet__handle')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('heading', { level: 2, name: 'Historique 1' })).toBeInTheDocument();
  });

  it('gives the focus to « Fermer », the least destructive button, rather than « Tout effacer »', async () => {
    await renderSheet();

    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
  });

  it('gives the focus to the field of a note, once opened on it by « Ajouter une note »', async () => {
    const entry = createTestEntry();
    const { store } = renderWithStore({ ui: <OpenSheet />, entries: [entry] });

    act(() => {
      store.dispatch(editHistoryNote(entry.id));
      store.dispatch(openHistorySheet());
    });

    expect(await screen.findByRole('textbox', { name: 'Note du calcul' })).toHaveFocus();
  });

  it('closes with « Fermer », then gives the focus back to the button that opened it', async () => {
    const { store, user, opener, unmount } = await renderSheet();

    await user.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(store.getState().historyView.isSheetOpen).toBe(false);

    unmount();

    expect(opener).toHaveFocus();
  });

  it('gives the focus to « Historique » when the button that opened it is gone', async () => {
    const historyButton = document.createElement('button');
    historyButton.className = HISTORY_BUTTON_CLASS;
    document.body.append(historyButton);
    const { user, opener, unmount } = await renderSheet();

    // The chip « Ajouter une note » leaves the page once its note is saved.
    opener.remove();
    await user.click(screen.getByRole('button', { name: 'Fermer' }));
    unmount();

    expect(historyButton).toHaveFocus();
  });

  it('closes with Escape, which the browser sends as a cancel', async () => {
    const { store, sheet } = await renderSheet();
    const cancel = new Event('cancel', { cancelable: true });

    act(() => {
      sheet.dispatchEvent(cancel);
    });

    expect(cancel.defaultPrevented).toBe(true);
    expect(store.getState().historyView.isSheetOpen).toBe(false);
  });

  it('closes on a press on the scrim, above the sheet, and not on the sheet', async () => {
    const { store, sheet } = await renderSheet();

    fireEvent.click(sheet, { clientY: SHEET_TOP + 10 });

    expect(store.getState().historyView.isSheetOpen).toBe(true);

    fireEvent.click(sheet, { clientY: SHEET_TOP - 10 });

    expect(store.getState().historyView.isSheetOpen).toBe(false);
  });

  it('follows a drag downwards, then closes from a quarter of its height (J71)', async () => {
    const { store, sheet } = await renderSheet();
    const handle = sheet.querySelector('.e-sheet__handle');
    if (!handle) throw new Error('the handle is rendered');

    fireEvent.pointerDown(handle, { pointerId: MOUSE_POINTER_ID, button: 0, clientY: 150 });
    fireEvent.pointerMove(sheet, { clientY: 250 });

    expect(sheet.style.transform).toBe('translateY(100px)');
    expect(sheet).toHaveClass('is-dragging');

    fireEvent.pointerMove(sheet, { clientY: 150 + SHEET_HEIGHT / 4 });
    fireEvent.pointerUp(sheet);

    expect(sheet.style.transform).toBe('');
    expect(sheet).not.toHaveClass('is-dragging');
    expect(store.getState().historyView.isSheetOpen).toBe(false);
  });

  it('slides back after a shorter drag, or one the browser cancels', async () => {
    const { store, sheet } = await renderSheet();
    const heading = screen.getByRole('heading', { level: 2 });

    fireEvent.pointerDown(heading, { pointerId: MOUSE_POINTER_ID, button: 0, clientY: 150 });
    fireEvent.pointerMove(sheet, { clientY: 200 });
    fireEvent.pointerUp(sheet);
    fireEvent.pointerDown(heading, { pointerId: MOUSE_POINTER_ID, button: 0, clientY: 150 });
    fireEvent.pointerMove(sheet, { clientY: 600 });
    fireEvent.pointerCancel(sheet);

    expect(sheet.style.transform).toBe('');
    expect(store.getState().historyView.isSheetOpen).toBe(true);
  });

  it('never moves from a press on a control', async () => {
    const { sheet } = await renderSheet();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Fermer' }), {
      pointerId: MOUSE_POINTER_ID,
      button: 0,
      clientY: 150
    });
    fireEvent.pointerMove(sheet, { clientY: 400 });

    expect(sheet.style.transform).toBe('');
  });

  it('shows the toast inside the sheet, above it', async () => {
    const { store, sheet } = await renderSheet();

    act(() => {
      store.dispatch(showToast({ message: 'Copié' }));
    });

    expect(sheet).toContainElement(screen.getByText('Copié'));
  });
});
