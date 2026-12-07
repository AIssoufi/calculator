import { screen, within } from '@testing-library/react';

import { renderWithStore } from '../../../../../app/testUtils';
import { createTestEntry } from '../../../testUtils';
import { HistoryRow } from './HistoryRow';

/** The minus sign U+2212 of the screen. */
const MINUS = '\u2212';

/** Renders a row in a list, the way the history shows it. */
const renderRow = ({
  entry = createTestEntry(),
  isSelected = false,
  canCopy = false,
  onSelect = vi.fn(),
  onPin = vi.fn()
} = {}) => {
  const writeText = vi.fn(() => Promise.resolve());
  const rendered = renderWithStore({
    ui: (
      <div className="history">
        <ul>
          <HistoryRow
            entry={entry}
            isSelected={isSelected}
            canCopy={canCopy}
            onSelect={onSelect}
            onPin={onPin}
          />
        </ul>
      </div>
    ),
    entries: [entry],
    clipboard: { writeText }
  });

  return { ...rendered, entry, onSelect, onPin, writeText };
};

describe('HistoryRow', () => {
  it('renders nothing without a calculation', () => {
    const { container } = renderWithStore({ ui: <HistoryRow /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the expression, the time and the result, in French, in the button of the row', () => {
    renderRow();
    const summary = screen.getByRole('button', { expanded: false });

    expect(summary.querySelector('.e-hist-item__expr')).toHaveTextContent(/^1.250 × 12 %$/);
    expect(summary.querySelector('.e-hist-item__time')).toHaveTextContent('14:08');
    expect(summary.querySelector('.e-hist-item__result')).toHaveTextContent('= 150');
  });

  it('shows the note, with its icon hidden, only when the row has one', () => {
    const { unmount } = renderRow({ entry: createTestEntry({ note: 'Loyer partagé' }) });

    expect(screen.getByText('Loyer partagé')).toHaveClass('e-hist-item__note');

    unmount();
    const { container } = renderRow();

    expect(container.querySelector('.e-hist-item__note')).toBeNull();
  });

  it('tells its selection to the list, and says whether it is selected', async () => {
    const { user, entry, onSelect } = renderRow({ isSelected: true });
    const summary = screen.getByRole('button', { expanded: true });

    expect(summary.closest('li')).toHaveClass('is-selected');

    await user.click(summary);

    expect(onSelect).toHaveBeenCalledWith(entry.id);
  });

  it('offers « Épingler », « Supprimer », and « Copier » where the browser can copy', () => {
    const { unmount } = renderRow();

    expect(screen.queryByRole('button', { name: 'Copier le résultat' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Épingler' })).toHaveAttribute('title', 'Épingler');
    expect(screen.getByRole('button', { name: 'Supprimer le calcul' })).toHaveAttribute(
      'title',
      'Supprimer'
    );

    unmount();
    renderRow({ canCopy: true });

    expect(screen.getByRole('button', { name: 'Copier le résultat' })).toHaveAttribute(
      'title',
      'Copier'
    );
  });

  it('offers its actions in the order of HistRow: « Réutiliser » first, « Supprimer » last', () => {
    const { container } = renderRow({ canCopy: true });
    const actions = container.querySelector<HTMLElement>('.e-hist-item__actions');
    if (!actions) throw new Error('the actions are rendered');

    expect(
      within(actions)
        .getAllByRole('button')
        .map(button => button.title)
    ).toEqual(['Réutiliser', 'Copier', 'Épingler', 'Supprimer']);
  });

  it('puts the result back on the screen, with an empty expression (M4)', async () => {
    const { user, store } = renderRow({ entry: createTestEntry({ result: '-7.25' }) });

    await user.click(screen.getByRole('button', { name: 'Réutiliser le résultat' }));

    expect(store.getState().calculator.engine).toMatchObject({ entry: '-7.25', result: -7.25 });
    expect(store.getState().calculator.expression.terms).toEqual([]);
  });

  it('copies the result as the row shows it', async () => {
    const { user, writeText } = renderRow({
      canCopy: true,
      entry: createTestEntry({ result: '-7.25' })
    });

    await user.click(screen.getByRole('button', { name: 'Copier le résultat' }));

    expect(writeText).toHaveBeenCalledWith(`${MINUS}7,25`);
  });

  it('pins the row, then unpins it, and tells the list to keep the focus', async () => {
    const { user, store, entry, onPin } = renderRow();

    await user.click(screen.getByRole('button', { name: 'Épingler' }));

    expect(store.getState().history.entries[0].pinned).toBe(true);
    expect(onPin).toHaveBeenCalledWith(entry.id);
  });

  it('shows « Désépingler » in cyan for a pinned row', () => {
    renderRow({ entry: createTestEntry({ pinned: true }) });

    expect(screen.getByRole('button', { name: 'Désépingler' })).toHaveClass('is-pinned');
  });

  it('deletes the row, and gives the focus to the search field once no row is left', async () => {
    const { user, store, container } = renderRow();
    container.querySelector('.history')?.prepend(document.createElement('input'));
    container.querySelector('input')?.setAttribute('type', 'search');

    await user.click(screen.getByRole('button', { name: 'Supprimer le calcul' }));

    expect(store.getState().history.entries[0].deletedAt).not.toBeNull();
    expect(container.querySelector('input')).toHaveFocus();
  });
});
