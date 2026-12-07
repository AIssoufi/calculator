import viewReducer, {
  closeHistorySheet,
  createHistoryViewState,
  openHistorySheet,
  selectIsPanelOpen,
  selectIsSheetOpen,
  toggleHistoryPanel
} from './viewSlice';

describe('historyViewSlice', () => {
  it('starts with the panel open and the sheet closed (J14)', () => {
    expect(viewReducer(undefined, { type: '@@init' })).toEqual({
      isPanelOpen: true,
      isSheetOpen: false
    });
  });

  it('starts with the panel the storage keeps closed', () => {
    expect(createHistoryViewState({ isPanelOpen: false })).toEqual({
      isPanelOpen: false,
      isSheetOpen: false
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

    expect(viewReducer(opened, openHistorySheet())).toEqual(opened);
  });
});
