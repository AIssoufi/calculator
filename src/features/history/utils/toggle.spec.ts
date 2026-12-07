import { closeHistorySheet, openHistorySheet, toggleHistoryPanel } from '../viewSlice';
import { getHistoryToggleAction } from './toggle';

describe('getHistoryToggleAction', () => {
  it.each([false, true])(
    'opens or closes the panel where the layout shows one, the sheet open: %s',
    isSheetOpen => {
      expect(getHistoryToggleAction({ showsPanel: true, isSheetOpen })).toEqual(
        toggleHistoryPanel()
      );
    }
  );

  it('opens the sheet elsewhere', () => {
    expect(getHistoryToggleAction({ showsPanel: false, isSheetOpen: false })).toEqual(
      openHistorySheet()
    );
  });

  it('closes the open sheet', () => {
    expect(getHistoryToggleAction({ showsPanel: false, isSheetOpen: true })).toEqual(
      closeHistorySheet()
    );
  });

  it('opens the sheet without parameters', () => {
    expect(getHistoryToggleAction()).toEqual(openHistorySheet());
  });
});
