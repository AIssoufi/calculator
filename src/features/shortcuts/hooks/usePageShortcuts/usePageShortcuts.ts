import { useEffect, useEffectEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { copyResult } from '../../../calculator/actions';
import { HISTORY_BUTTON_SELECTOR, PANEL_LAYOUT_QUERY } from '../../../history/constants';
import { useMediaQuery } from '../../../../hooks/useMediaQuery';
import { getHistoryToggleAction } from '../../../history/utils/toggle';
import { selectIsSheetOpen } from '../../../history/viewSlice';
import { openSettingsPanel } from '../../../settings/settingsSlice';
import {
  getOpenDialog,
  hasSelectedText,
  isApplePlatform,
  isEditableTarget,
  isInHistoryPanel,
  isRepeatedEscape,
  matchPageShortcut
} from '../../utils';

/**
 * Listens to the keyboard of the whole page for its shortcuts (Settings mockup): H opens or closes
 * the history, in its panel or its sheet, and Ctrl C, or ⌘C on a Mac, copies the result, with the
 * toast « Copié » and a small cyan burst, and `?` opens the Settings panel on the list of the
 * shortcuts. A key held down, typed in a field or combined with another modifier, selected text
 * and an open dialog or menu leave the press to the browser (see `matchPageShortcut`). A held
 * Escape counts as one press for the whole page: its auto-repeats are cancelled, so that they do not
 * close the sheet under the menu or the dialog that the press closed. Must be called inside a
 * react-redux `<Provider>`, once for the page.
 */
export function usePageShortcuts(): void {
  const dispatch = useAppDispatch();
  const showsPanel = useMediaQuery(PANEL_LAYOUT_QUERY);
  const isSheetOpen = useAppSelector(selectIsSheetOpen);

  // An effect event reads the latest layout and sheet, so the listener is added only once.
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented) {
      return;
    }

    if (isRepeatedEscape(event)) {
      event.preventDefault();

      return;
    }

    const shortcut = matchPageShortcut({
      press: event,
      isApple: isApplePlatform(navigator.platform),
      isInField: isEditableTarget(event.target),
      hasSelection: hasSelectedText(document.getSelection()),
      openDialog: getOpenDialog(document)
    });

    if (shortcut === null) {
      return;
    }

    event.preventDefault();

    if (shortcut === 'toggleHistory') {
      // The panel leaves the page as it closes: the focus it holds goes back to « Historique », as
      // the sheet gives it back.
      const closesPanelWithFocus = showsPanel && isInHistoryPanel(document.activeElement);

      dispatch(getHistoryToggleAction({ showsPanel, isSheetOpen }));

      if (closesPanelWithFocus) {
        document.querySelector<HTMLElement>(HISTORY_BUTTON_SELECTOR)?.focus();
      }
    } else if (shortcut === 'showShortcuts') {
      dispatch(openSettingsPanel('shortcuts'));
    } else {
      dispatch(copyResult());
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      handleKeyDown(event);
    };

    document.addEventListener('keydown', listener);

    return () => {
      document.removeEventListener('keydown', listener);
    };
  }, []);
}
