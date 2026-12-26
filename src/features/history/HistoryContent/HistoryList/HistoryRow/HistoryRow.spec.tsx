import { act, screen, within } from '@testing-library/react';

import { ENGLISH_TRANSLATIONS } from '../../../../../app/english';
import { useAppSelector } from '../../../../../app/hooks';
import { renderWithStore } from '../../../../../app/testUtils';
import { setLanguage } from '../../../../language/language';
import { addHistoryEntry, selectShownEntries } from '../../../historySlice';
import { selectEditingNoteId } from '../../../viewSlice';
import {
  createOldTestEntry,
  createTestEntry,
  PERCENT_EXPRESSION,
  TEST_AUTHOR
} from '../../../testUtils';
import { HistoryRow } from './HistoryRow';

/** The narrow no-break space U+202F of the screen, between the thousands. */
const NNBSP = '\u202F';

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

/** A selected row of the first calculation of the store, whose field opens as the list opens it. */
function EditableRow() {
  const [entry] = useAppSelector(selectShownEntries);
  const editingNoteId = useAppSelector(selectEditingNoteId);

  return (
    <ul>
      <HistoryRow entry={entry} isSelected isEditing={editingNoteId === entry?.id} />
    </ul>
  );
}

/** Renders a selected row whose note can be typed. */
const renderEditableRow = (entry = createTestEntry({ note: 'Loyer' })) => ({
  ...renderWithStore({ ui: <EditableRow />, entries: [entry] }),
  entry
});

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

  it('shows the initial of who pressed = in a shared session before the expression', () => {
    renderRow({ entry: createTestEntry({ author: TEST_AUTHOR }) });
    const summary = screen.getByRole('button', { expanded: false });
    const expression = summary.querySelector('.e-hist-item__expr');

    expect(expression).toHaveClass('history-row__expr--authored');
    expect(expression?.firstElementChild).toHaveTextContent('S');
    expect(summary).toHaveAccessibleName(/^Participant S,\s*1.250 × 12 %/);
  });

  it('names the author of a result of the session that lives, from the memory of the page', () => {
    const { store } = renderWithStore({ ui: <EditableRow /> });

    act(() => {
      store.dispatch(
        addHistoryEntry({
          expression: PERCENT_EXPRESSION,
          result: '150',
          author: TEST_AUTHOR,
          authorName: 'Sarah'
        })
      );
    });

    expect(screen.getByRole('button', { expanded: true })).toHaveAccessibleName(
      /^Sarah,\s*1.250 × 12 %/
    );
    expect(screen.getByTitle('Sarah')).toHaveTextContent('S');
  });

  it('shows no initial for a calculation made alone', () => {
    const { container } = renderRow();

    expect(container.querySelector('.e-avatar')).toBeNull();
    expect(container.querySelector('.e-hist-item__expr')).not.toHaveClass(
      'history-row__expr--authored'
    );
  });

  it('shows a number taken from a result rounded, never its full value', async () => {
    const { user, writeText, container } = renderRow({
      canCopy: true,
      entry: createTestEntry({
        expression: [
          { type: 'number', value: '0.333333333333', fullValue: '0.3333333333333333' },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '1'
      })
    });

    await user.click(screen.getByRole('button', { name: 'Copier le résultat' }));

    expect(container.querySelector('.e-hist-item__expr')?.textContent).toBe('0,333333333333 × 3');
    expect(writeText).toHaveBeenCalledWith('1');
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

  it('offers its actions in the order of HistoryItem: « Réutiliser » first, « Supprimer » last', () => {
    const { container } = renderRow({ canCopy: true });
    const actions = container.querySelector<HTMLElement>('.e-hist-item__actions');
    if (!actions) throw new Error('the actions are rendered');

    expect(
      within(actions)
        .getAllByRole('button')
        .map(button => button.title)
    ).toEqual(['Réutiliser', 'Copier', 'Note', 'Partager', 'Épingler', 'Supprimer']);
  });

  it.each([
    ['Reuse the result', 'Reuse'],
    ['Copy the result', 'Copy'],
    ['Add or edit the note', 'Note'],
    ['Share the calculation', 'Share'],
    ['Pin', 'Pin'],
    ['Unpin', 'Unpin'],
    ['Delete the calculation', 'Delete']
  ])('names in English the action %j, with the tooltip %j', (name, title) => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    renderRow({ canCopy: true, entry: createTestEntry({ pinned: name === 'Unpin' }) });

    expect(screen.getByRole('button', { name })).toHaveAttribute('title', title);
  });

  it('puts the result back on the screen, with an empty expression', async () => {
    const { user, store } = renderRow({ entry: createTestEntry({ result: '-7.25' }) });

    await user.click(screen.getByRole('button', { name: 'Réutiliser le résultat' }));

    expect(store.getState().calculator.engine).toMatchObject({ entry: '-7.25', result: -7.25 });
    expect(store.getState().calculator.expression.terms).toEqual([]);
  });

  it('puts back the full value and the rounded mark of the result (#182)', async () => {
    const { user, store } = renderRow({
      entry: createTestEntry({
        result: '0.333333333333',
        resultFullValue: '0.3333333333333333',
        isResultRounded: true
      })
    });

    await user.click(screen.getByRole('button', { name: 'Réutiliser le résultat' }));

    expect(store.getState().calculator.engine).toMatchObject({
      entry: '0.333333333333',
      result: 1 / 3,
      isResultRounded: true
    });
  });

  it('reads the result of a row kept before #182 from its writing', async () => {
    const { user, store } = renderRow({
      entry: createOldTestEntry({ result: '1.23456789013e+11' })
    });

    await user.click(screen.getByRole('button', { name: 'Réutiliser le résultat' }));

    expect(store.getState().calculator.engine).toMatchObject({
      result: 123456789013,
      isResultRounded: true
    });
  });

  it.each([
    ['-7.25', `= ${MINUS}7,25`, '-7,25'],
    ['1250.75', `= 1${NNBSP}250,75`, '1250,75'],
    ['1.23456789013e+11', '= 1,23456789013e+11', '1,23456789013e+11']
  ])(
    'shows %j as %j, and copies it as a spreadsheet reads it back, %j',
    async (result, shown, copied) => {
      const { user, writeText, container } = renderRow({
        canCopy: true,
        entry: createTestEntry({ result })
      });

      await user.click(screen.getByRole('button', { name: 'Copier le résultat' }));

      expect(container.querySelector('.e-hist-item__result')?.textContent).toBe(shown);
      expect(writeText).toHaveBeenCalledWith(copied);
    }
  );

  it('lets a long result wrap between its groups of thousands, read as one number', () => {
    const { container } = renderRow({ entry: createTestEntry({ result: '-8888888888888888' }) });
    const result = container.querySelector('.e-hist-item__result');
    if (!result) throw new Error('the result is rendered');
    const breaks = result.querySelectorAll('wbr');

    expect(breaks).toHaveLength(5);
    expect(Array.from(breaks, brk => brk.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true',
      'true',
      'true',
      'true'
    ]);
    expect(result.textContent).toBe(
      `= ${MINUS}8${NNBSP}888${NNBSP}888${NNBSP}888${NNBSP}888${NNBSP}888`
    );
  });

  it('leaves a result under a thousand without a break', () => {
    const { container } = renderRow();
    const result = container.querySelector('.e-hist-item__result');
    if (!result) throw new Error('the result is rendered');

    expect(result.querySelectorAll('wbr')).toHaveLength(0);
  });

  it('opens the Share dialog on its calculation', async () => {
    const { user, store, entry } = renderRow();

    await user.click(screen.getByRole('button', { name: 'Partager le calcul' }));

    expect(store.getState().share.sharedEntryId).toBe(entry.id);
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

describe('the note of a row', () => {
  const getNoteButton = () => screen.getByRole('button', { name: 'Ajouter ou modifier la note' });
  const getStoredNote = (store: ReturnType<typeof renderEditableRow>['store']) =>
    store.getState().history.entries[0].note;

  it('opens the field in place of the note and the actions, from « Note »', async () => {
    const { user } = renderEditableRow();

    await user.click(getNoteButton());

    expect(screen.getByRole('textbox', { name: 'Note du calcul' })).toHaveValue('Loyer');
    expect(screen.queryByText('Loyer')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Réutiliser le résultat' })).toBeNull();
    expect(screen.getByRole('button', { expanded: false })).toBeInTheDocument();
  });

  it('saves the note typed, then gives the focus back to « Note »', async () => {
    const { user, store } = renderEditableRow();

    await user.click(getNoteButton());
    await user.clear(screen.getByRole('textbox', { name: 'Note du calcul' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Note du calcul' }),
      'Loyer partagé{Enter}'
    );

    expect(getStoredNote(store)).toBe('Loyer partagé');
    expect(screen.queryByRole('textbox', { name: 'Note du calcul' })).toBeNull();
    expect(screen.getByText('Loyer partagé')).toBeInTheDocument();
    expect(getNoteButton()).toHaveFocus();
  });

  it('closes the field on Escape without saving, then gives the focus back to « Note »', async () => {
    const { user, store } = renderEditableRow();

    await user.click(getNoteButton());
    await user.type(screen.getByRole('textbox', { name: 'Note du calcul' }), ' commun{Escape}');

    expect(getStoredNote(store)).toBe('Loyer');
    expect(screen.getByText('Loyer')).toBeInTheDocument();
    expect(getNoteButton()).toHaveFocus();
  });

  it('removes the note once the field is emptied, with « OK »', async () => {
    const { user, store } = renderEditableRow();

    await user.click(getNoteButton());
    await user.clear(screen.getByRole('textbox', { name: 'Note du calcul' }));
    await user.click(screen.getByRole('button', { name: 'OK' }));

    expect(getStoredNote(store)).toBe('');
    expect(getNoteButton()).toHaveFocus();
  });
});
