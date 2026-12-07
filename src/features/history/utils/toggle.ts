import type { UnknownAction } from '@reduxjs/toolkit';

import { closeHistorySheet, openHistorySheet, toggleHistoryPanel } from '../viewSlice';

/** Parameters of {@link getHistoryToggleAction}. */
interface GetHistoryToggleActionParams {
  /** Whether the layout shows the history in a panel, beyond `bp-wide`, rather than a sheet. */
  showsPanel?: boolean;
  /** Whether the sheet is open. @default false */
  isSheetOpen?: boolean;
}

/**
 * Gives the action that opens or closes the history, as the button « Historique » and H do: the
 * panel opens or closes where the layout shows one, and elsewhere the sheet opens, or closes when
 * it is open.
 *
 * @returns The action to dispatch.
 * @example getHistoryToggleAction({ showsPanel: false, isSheetOpen: true }) // closeHistorySheet()
 */
export const getHistoryToggleAction = ({
  showsPanel = false,
  isSheetOpen = false
}: GetHistoryToggleActionParams = {}): UnknownAction => {
  if (showsPanel) {
    return toggleHistoryPanel();
  }

  return isSheetOpen ? closeHistorySheet() : openHistorySheet();
};
