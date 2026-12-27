import { act, screen, within } from '@testing-library/react';

import { ENGLISH_TRANSLATIONS } from '../../../../app/english';
import { useAppSelector } from '../../../../app/hooks';
import { renderWithStore } from '../../../../app/testUtils';
import { setLanguage } from '../../../language/language';
import { languageShown, selectLanguage } from '../../../language/languageSlice';
import { selectShownEntries } from '../../historySlice';
import { createTestEntry, TEST_NOW } from '../../testUtils';
import type { HistoryEntry } from '../../types';
import { editHistoryNote, selectIsPanelOpen, toggleHistoryPanel } from '../../viewSlice';
import { HistoryList } from './HistoryList';

/** A day in milliseconds, between the entries of yesterday and of today. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Renders the list of the entries of the store, inside a history, as the panel does. */
function ListOfStore() {
  const entries = useAppSelector(selectShownEntries);

  return (
    <div className="history">
      <HistoryList entries={entries} hasHistory={entries.length > 0} />
    </div>
  );
}

/** Renders the list of the store while the panel is open, as the panel mounts it. */
function ListOfOpenPanel() {
  const isOpen = useAppSelector(selectIsPanelOpen);

  return isOpen ? <ListOfStore /> : null;
}

/** Renders the list of the store inside a parent that the language redraws, as the app does. */
function RedrawnList() {
  useAppSelector(selectLanguage);

  return <ListOfStore />;
}

/** Renders the list of the entries given. */
const renderList = (entries: HistoryEntry[]) => renderWithStore({ ui: <ListOfStore />, entries });

/** Gives the headings of the groups, in the order of the list. */
const getGroupHeadings = () =>
  screen.getAllByRole('heading', { level: 3 }).map(heading => heading.textContent);

describe('HistoryList', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('groups the rows: « Épinglés » first, then each day, newest first', () => {
    renderList([
      createTestEntry({ note: 'Aujourd’hui' }),
      createTestEntry({ createdAt: TEST_NOW - DAY_MS, note: 'Hier' }),
      createTestEntry({ createdAt: TEST_NOW - DAY_MS, pinned: true, note: 'Loyer' })
    ]);

    expect(getGroupHeadings()).toEqual(['Épinglés', "Aujourd'hui", 'Hier']);
    expect(screen.getAllByRole('list')).toHaveLength(3);
  });

  it('lists the rows in one list without a heading when it does not group them by day', () => {
    const entries = [
      createTestEntry({ note: 'Aujourd’hui' }),
      createTestEntry({ createdAt: TEST_NOW - DAY_MS, pinned: true, note: 'Loyer' })
    ];

    renderWithStore({ ui: <HistoryList entries={entries} isGroupedByDay={false} /> });

    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getAllByRole('list')).toHaveLength(1);
    expect(screen.getAllByRole('listitem').map(row => row.textContent)).toEqual([
      expect.stringContaining('Aujourd’hui'),
      expect.stringContaining('Loyer')
    ]);
  });

  it('shows the text of an empty history', () => {
    renderList([]);

    expect(screen.getByText("Aucun calcul pour l'instant")).toHaveClass('history__empty');
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('quotes the search when the history holds calculations but none is found', () => {
    renderWithStore({ ui: <HistoryList entries={[]} query="loyer" hasHistory /> });

    expect(screen.getByText('Aucun calcul ne correspond à « loyer »')).toBeInTheDocument();
  });

  it('shows the text of an empty history in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    renderList([]);

    expect(screen.getByText('No calculations yet')).toHaveClass('history__empty');
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('quotes the search in English when the history holds calculations but none is found', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    renderWithStore({ ui: <HistoryList entries={[]} query="xyz" hasHistory /> });

    expect(screen.getByText('No calculation matches "xyz"')).toBeInTheDocument();
  });

  it('groups the rows under the headings Pinned, Today and Yesterday in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    renderList([
      createTestEntry({ note: 'Aujourd’hui' }),
      createTestEntry({ createdAt: TEST_NOW - DAY_MS, note: 'Hier' }),
      createTestEntry({ createdAt: TEST_NOW - DAY_MS, pinned: true, note: 'Loyer' })
    ]);

    expect(getGroupHeadings()).toEqual(['Pinned', 'Today', 'Yesterday']);
  });

  it('names its groups in the new language when it changes while the list is open', () => {
    const { store } = renderWithStore({
      ui: <RedrawnList />,
      entries: [createTestEntry(), createTestEntry({ pinned: true })]
    });

    expect(getGroupHeadings()).toEqual(['Épinglés', "Aujourd'hui"]);

    act(() => {
      setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
      store.dispatch(languageShown('en'));
    });

    expect(getGroupHeadings()).toEqual(['Pinned', 'Today']);
    expect(screen.getAllByText('1,250 × 12%')).toHaveLength(2);
  });

  it('writes the calculation 1,250 × 12% in English, and keeps its French note', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    renderList([createTestEntry({ note: 'TVA facture Dupont' })]);

    expect(screen.getByText('1,250 × 12%')).toBeInTheDocument();
    expect(screen.getByText('TVA facture Dupont')).toBeInTheDocument();
  });

  it('selects a single row at a time, and unselects it on a second press', async () => {
    vi.useRealTimers();
    const { user } = renderList([createTestEntry(), createTestEntry()]);
    const [first, second] = screen.getAllByRole('button', { expanded: false });

    await user.click(first);

    expect(first).toHaveAttribute('aria-expanded', 'true');

    await user.click(second);

    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(second).toHaveAttribute('aria-expanded', 'true');

    await user.click(second);

    expect(second).toHaveAttribute('aria-expanded', 'false');
  });

  it('moves a pinned row to « Épinglés », keeping its selection and its focus', async () => {
    vi.useRealTimers();
    const { user } = renderList([createTestEntry({ note: 'Courses' }), createTestEntry()]);
    const row = screen.getByText('Courses').closest('li');
    if (!row) throw new Error('the row is rendered');

    await user.click(within(row).getByRole('button', { expanded: false }));
    await user.click(within(row).getByRole('button', { name: 'Épingler' }));

    const pinnedRow = screen.getByText('Courses').closest('li');
    if (!pinnedRow) throw new Error('the pinned row is rendered');

    expect(getGroupHeadings()[0]).toBe('Épinglés');
    expect(within(pinnedRow).getByRole('button', { expanded: true })).toBeInTheDocument();
    expect(within(pinnedRow).getByRole('button', { name: 'Désépingler' })).toHaveFocus();
  });

  it('selects a row pinned from the keyboard without being selected, so that it keeps the focus', async () => {
    vi.useRealTimers();
    const { user } = renderList([createTestEntry({ note: 'Loyer' }), createTestEntry()]);
    const row = screen.getByText('Loyer').closest('li');
    if (!row) throw new Error('the row is rendered');

    within(row).getByRole('button', { name: 'Épingler' }).focus();
    await user.keyboard('{Enter}');

    const pinnedRow = screen.getByText('Loyer').closest('li');
    if (!pinnedRow) throw new Error('the pinned row is rendered');

    expect(pinnedRow).toHaveClass('is-selected');
    expect(within(pinnedRow).getByRole('button', { name: 'Désépingler' })).toHaveFocus();
  });

  it('gives the focus to the next row once a row is deleted', async () => {
    vi.useRealTimers();
    const { user } = renderList([createTestEntry({ note: 'Premier' }), createTestEntry()]);
    const [firstDelete] = screen.getAllByRole('button', { name: 'Supprimer le calcul' });

    await user.click(firstDelete);

    expect(screen.queryByText('Premier')).toBeNull();
    expect(screen.getByRole('button', { expanded: false })).toHaveFocus();
  });

  it('selects the row whose note is typed, so that « Note » takes the focus back', async () => {
    const entry = createTestEntry();
    const { store, user } = renderList([entry]);

    act(() => {
      store.dispatch(editHistoryNote(entry.id));
    });
    await user.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: 'Ajouter ou modifier la note' })).toHaveFocus();
    expect(screen.getByRole('button', { expanded: true })).toBeInTheDocument();
  });

  it('selects the row of a note when the list opens on its field, as from the chip', async () => {
    const entry = createTestEntry();
    const { store, user } = renderWithStore({ ui: <ListOfOpenPanel />, entries: [entry] });

    act(() => {
      store.dispatch(toggleHistoryPanel());
    });
    act(() => {
      store.dispatch(editHistoryNote(entry.id));
      store.dispatch(toggleHistoryPanel());
    });

    expect(screen.getByRole('textbox', { name: 'Note du calcul' })).toHaveFocus();

    await user.keyboard('Courses{Enter}');

    expect(screen.getByRole('button', { name: 'Ajouter ou modifier la note' })).toHaveFocus();
    expect(screen.getByRole('button', { expanded: true })).toBeInTheDocument();
  });
});
