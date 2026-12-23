import { act, screen } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { pressDigit, pressEquals } from '../../calculator/calculatorSlice';
import { stubMatchMedia } from '../../effects/testUtils';
import { addHistoryEntry, saveHistoryNote } from '../historySlice';
import { LastNote } from './LastNote';

/** A calculation of the history, as the recording listener adds it after `=`. */
const CALCULATION = Object.freeze({
  expression: [{ type: 'number' as const, value: '12' }],
  result: '12'
});

/** Renders the chip, then adds a calculation as `=` does, in a layout with the panel or not. */
const renderAfterEquals = ({ showsPanel = true } = {}) => {
  stubMatchMedia(showsPanel);
  const rendered = renderWithStore({ ui: <LastNote /> });
  const added = addHistoryEntry(CALCULATION);

  act(() => {
    rendered.store.dispatch(pressEquals());
    rendered.store.dispatch(added);
  });

  return { ...rendered, id: added.payload.id };
};

describe('LastNote', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders nothing before a calculation', () => {
    const { container } = renderWithStore({ ui: <LastNote /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('offers « Ajouter une note » after =, which opens the panel on the field', async () => {
    const { store, user, id } = renderAfterEquals();

    await user.click(screen.getByRole('button', { name: 'Ajouter une note' }));

    expect(store.getState().historyView).toMatchObject({ isPanelOpen: true, editingNoteId: id });
  });

  it('opens the sheet on the field below bp-wide', async () => {
    const { store, user, id } = renderAfterEquals({ showsPanel: false });

    await user.click(screen.getByRole('button', { name: 'Ajouter une note' }));

    expect(store.getState().historyView).toMatchObject({ isSheetOpen: true, editingNoteId: id });
  });

  it('shows the chip of the design system after =, in amber', () => {
    renderAfterEquals();

    expect(screen.getByRole('button', { name: 'Ajouter une note' })).toHaveClass(
      'e-chip',
      'e-chip--amber'
    );
  });

  it('shows the note once saved, in place of the chip, in e-screen__note (J92)', () => {
    const { store, id } = renderAfterEquals();

    act(() => {
      store.dispatch(saveHistoryNote({ id, note: 'TVA facture Dupont' }));
    });

    expect(screen.getByText('TVA facture Dupont')).toHaveClass('e-screen__note');
    expect(screen.queryByRole('button', { name: 'Ajouter une note' })).toBeNull();
  });

  it('keeps the chip, then the note, in the box that measures the room of the screen (#415)', () => {
    const { store, container, id } = renderAfterEquals();
    const room = container.querySelector<HTMLElement>('.last-note');

    expect(room).toContainElement(screen.getByRole('button', { name: 'Ajouter une note' }));

    act(() => {
      store.dispatch(saveHistoryNote({ id, note: 'TVA facture Dupont' }));
    });

    expect(room).toContainElement(screen.getByText('TVA facture Dupont'));
  });

  it('leaves once the next key leaves the result', () => {
    const { store, container } = renderAfterEquals();

    act(() => {
      store.dispatch(pressDigit('4'));
    });

    expect(container).toBeEmptyDOMElement();
  });
});
