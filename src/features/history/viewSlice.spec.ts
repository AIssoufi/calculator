import { pressDigit, pressEquals } from '../calculator/calculatorSlice';
import {
  addHistoryEntry,
  clearHistory,
  createHistoryState,
  deleteHistoryEntry,
  replaceHistoryEntries,
  saveHistoryNote
} from './historySlice';
import { createTestEntry, TEST_NOW } from './testUtils';
import viewReducer, {
  addLastEntryNote,
  closeExplanation,
  closeHistorySheet,
  closeNoteEditor,
  createHistoryViewState,
  editHistoryNote,
  historyImportClosed,
  historyImportOpened,
  openExplanation,
  openHistorySheet,
  selectEditingNoteId,
  selectExplanation,
  selectIsHistoryImportOpen,
  selectIsPanelOpen,
  selectIsSheetOpen,
  selectLastEntry,
  toggleHistoryPanel
} from './viewSlice';

/** A calculation of the history, as the recording listener adds it. */
const CALCULATION = Object.freeze({
  expression: [{ type: 'number' as const, value: '12' }],
  result: '12'
});

describe('historyViewSlice', () => {
  it('starts with the panel open and the sheet closed (J14)', () => {
    expect(viewReducer(undefined, { type: '@@init' })).toEqual({
      isPanelOpen: true,
      isSheetOpen: false,
      editingNoteId: null,
      lastEntryId: null,
      isImportOpen: false,
      explanation: null
    });
  });

  it('starts with the panel the storage keeps closed', () => {
    expect(createHistoryViewState({ isPanelOpen: false })).toEqual({
      isPanelOpen: false,
      isSheetOpen: false,
      editingNoteId: null,
      lastEntryId: null,
      isImportOpen: false,
      explanation: null
    });
  });

  it('closes the panel, then opens it again', () => {
    const closed = viewReducer(createHistoryViewState(), toggleHistoryPanel());

    expect(selectIsPanelOpen({ historyView: closed })).toBe(false);
    expect(selectIsPanelOpen({ historyView: viewReducer(closed, toggleHistoryPanel()) })).toBe(
      true
    );
  });

  it('opens the sheet, then closes it, whatever the panel', () => {
    const opened = viewReducer(createHistoryViewState(), openHistorySheet());

    expect(selectIsSheetOpen({ historyView: opened })).toBe(true);
    expect(selectIsPanelOpen({ historyView: opened })).toBe(true);
    expect(selectIsSheetOpen({ historyView: viewReducer(opened, closeHistorySheet()) })).toBe(
      false
    );
  });

  it('keeps the sheet open when asked to open it twice', () => {
    const opened = viewReducer(createHistoryViewState(), openHistorySheet());

    expect(viewReducer(opened, openHistorySheet())).toBe(opened);
  });

  it('gives back the same state for a key while no calculation is the last', () => {
    const state = createHistoryViewState();

    expect(viewReducer(state, pressDigit('1'))).toBe(state);
    expect(viewReducer(state, closeNoteEditor())).toBe(state);
    expect(viewReducer(state, clearHistory())).toBe(state);
  });
});

describe('the explanation of the order of the operations (#413)', () => {
  /** What the button of the screen opens, with the keyboard, after a calculation. */
  const EXPLANATION = Object.freeze({ terms: CALCULATION.expression, takesFocus: true });

  /** The view once the explanation is open. */
  const openFrom = (state = createHistoryViewState()) =>
    viewReducer(state, openExplanation(EXPLANATION));

  it('takes the place of the panel, which comes back once it closes', () => {
    const opened = openFrom();
    const closed = viewReducer(opened, closeExplanation());

    expect(selectExplanation({ historyView: opened })).toEqual(EXPLANATION);
    expect(selectIsPanelOpen({ historyView: opened })).toBe(false);
    expect(selectExplanation({ historyView: closed })).toBeNull();
    expect(selectIsPanelOpen({ historyView: closed })).toBe(true);
  });

  it('leaves a panel hidden before it hidden after it', () => {
    const opened = openFrom(createHistoryViewState({ isPanelOpen: false }));

    expect(selectIsPanelOpen({ historyView: viewReducer(opened, closeExplanation()) })).toBe(false);
  });

  it.each([true, false])(
    'gives its place to the history with « Historique », the panel open before: %s',
    isPanelOpen => {
      const opened = openFrom(createHistoryViewState({ isPanelOpen }));
      const toggled = viewReducer(opened, toggleHistoryPanel());

      expect(selectExplanation({ historyView: toggled })).toBeNull();
      expect(selectIsPanelOpen({ historyView: toggled })).toBe(true);
    }
  );

  it('closes the field of a note when it opens', () => {
    const editing = viewReducer(createHistoryViewState(), editHistoryNote('entry-1'));

    expect(selectEditingNoteId({ historyView: openFrom(editing) })).toBeNull();
  });

  it.each([true, false])('gives its place to the note of the result, in the panel: %s', inPanel => {
    const added = addHistoryEntry(CALCULATION);
    const recorded = viewReducer(createHistoryViewState(), added);
    const noted = viewReducer(openFrom(recorded), addLastEntryNote({ inPanel }));

    expect(selectExplanation({ historyView: noted })).toBeNull();
    expect(selectEditingNoteId({ historyView: noted })).toBe(added.payload.id);
  });

  it('stays the same while keys are pressed, and once closed twice', () => {
    const opened = openFrom();
    const closed = viewReducer(opened, closeExplanation());

    expect(viewReducer(opened, pressDigit('1'))).toBe(opened);
    expect(viewReducer(closed, closeExplanation())).toBe(closed);
  });
});

describe('the import of the history of the device', () => {
  it('opens the import, then closes it', () => {
    const opened = viewReducer(createHistoryViewState(), historyImportOpened());

    expect(selectIsHistoryImportOpen({ historyView: opened })).toBe(true);
    expect(
      selectIsHistoryImportOpen({ historyView: viewReducer(opened, historyImportClosed()) })
    ).toBe(false);
  });

  it('keeps the rest of the view as it was', () => {
    const state = createHistoryViewState({ isPanelOpen: false });
    const opened = viewReducer(state, historyImportOpened());

    expect(opened).toEqual({ ...state, isImportOpen: true });
    expect(viewReducer(opened, historyImportOpened())).toBe(opened);
  });
});

describe('the note of a row', () => {
  it('opens the field of a row, then closes it without saving', () => {
    const editing = viewReducer(createHistoryViewState(), editHistoryNote('entry-1'));

    expect(editing.editingNoteId).toBe('entry-1');
    expect(viewReducer(editing, closeNoteEditor()).editingNoteId).toBeNull();
  });

  it('closes the field once the note is saved, the history cleared or a calculation added', () => {
    const editing = viewReducer(createHistoryViewState(), editHistoryNote('entry-1'));

    expect(
      viewReducer(editing, saveHistoryNote({ id: 'entry-1', note: 'TVA' })).editingNoteId
    ).toBeNull();
    expect(viewReducer(editing, clearHistory()).editingNoteId).toBeNull();
    expect(viewReducer(editing, addHistoryEntry(CALCULATION)).editingNoteId).toBeNull();
  });

  it('keeps the field open while another row is deleted', () => {
    const editing = viewReducer(createHistoryViewState(), editHistoryNote('entry-1'));

    expect(viewReducer(editing, deleteHistoryEntry('entry-2')).editingNoteId).toBe('entry-1');
  });

  it('closes the field when its row is deleted', () => {
    const editing = viewReducer(createHistoryViewState(), editHistoryNote('entry-1'));

    expect(viewReducer(editing, deleteHistoryEntry('entry-1')).editingNoteId).toBeNull();
  });

  it('closes the field with the sheet, and with the panel once it closes', () => {
    const inSheet = viewReducer(
      viewReducer(createHistoryViewState(), openHistorySheet()),
      editHistoryNote('entry-1')
    );
    const inPanel = viewReducer(createHistoryViewState(), editHistoryNote('entry-1'));
    const inClosedPanel = viewReducer(
      createHistoryViewState({ isPanelOpen: false }),
      editHistoryNote('entry-1')
    );

    expect(viewReducer(inSheet, closeHistorySheet()).editingNoteId).toBeNull();
    expect(viewReducer(inPanel, toggleHistoryPanel()).editingNoteId).toBeNull();
    expect(viewReducer(inClosedPanel, toggleHistoryPanel()).editingNoteId).toBe('entry-1');
  });

  it('closes the field when another tab deleted its row, and only then', () => {
    const editing = viewReducer(createHistoryViewState(), editHistoryNote('entry-1'));
    const kept = createTestEntry({ id: 'entry-1' });
    const deleted = createTestEntry({ id: 'entry-1', deletedAt: TEST_NOW });
    const other = createTestEntry({ id: 'entry-2' });

    expect(viewReducer(editing, replaceHistoryEntries([kept, other])).editingNoteId).toBe(
      'entry-1'
    );
    expect(viewReducer(editing, replaceHistoryEntries([deleted, other])).editingNoteId).toBeNull();
    expect(viewReducer(editing, replaceHistoryEntries([other])).editingNoteId).toBeNull();
    expect(viewReducer(editing, replaceHistoryEntries([])).editingNoteId).toBeNull();
  });
});

describe('the last calculation', () => {
  it('remembers the calculation that = adds, until the next key', () => {
    const added = addHistoryEntry(CALCULATION);
    const afterEquals = viewReducer(viewReducer(createHistoryViewState(), pressEquals()), added);

    expect(afterEquals.lastEntryId).toBe(added.payload.id);
    expect(viewReducer(afterEquals, pressDigit('7')).lastEntryId).toBeNull();
  });

  it('opens the panel on the field of its note, from the chip under the result', () => {
    const added = addHistoryEntry(CALCULATION);
    const closed = viewReducer(createHistoryViewState({ isPanelOpen: false }), added);
    const opened = viewReducer(closed, addLastEntryNote({ inPanel: true }));

    expect(opened).toMatchObject({ isPanelOpen: true, isSheetOpen: false });
    expect(opened.editingNoteId).toBe(added.payload.id);
  });

  it('opens the sheet on the field of its note, below bp-wide', () => {
    const added = addHistoryEntry(CALCULATION);
    const opened = viewReducer(
      viewReducer(createHistoryViewState(), added),
      addLastEntryNote({ inPanel: false })
    );

    expect(opened).toMatchObject({ isSheetOpen: true, editingNoteId: added.payload.id });
  });

  it('opens nothing once the screen left the last calculation', () => {
    const state = createHistoryViewState({ isPanelOpen: false });

    expect(viewReducer(state, addLastEntryNote({ inPanel: true }))).toBe(state);
  });
});

describe('selectors', () => {
  const entry = createTestEntry({ id: 'last' });
  const createRootState = (lastEntryId: string | null, entries = [entry]) => ({
    history: createHistoryState(entries),
    historyView: { ...createHistoryViewState(), lastEntryId, editingNoteId: 'last' }
  });

  it('selects the row whose note is typed', () => {
    expect(selectEditingNoteId(createRootState(null))).toBe('last');
  });

  it('selects the last calculation while the history holds it', () => {
    expect(selectLastEntry(createRootState('last'))).toEqual(entry);
  });

  it('selects no calculation once the screen left it, or once it is deleted', () => {
    const deleted = createTestEntry({ id: 'last', deletedAt: 1 });

    expect(selectLastEntry(createRootState(null))).toBeUndefined();
    expect(selectLastEntry(createRootState('last', [deleted]))).toBeUndefined();
    expect(selectLastEntry(createRootState('missing'))).toBeUndefined();
  });
});
