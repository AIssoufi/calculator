import type { MouseEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { KEYBOARD_CLICK_DETAIL } from '../../calculator/constants';
import { getTexts } from '../../language/language';
import { PANEL_LAYOUT_QUERY } from '../constants';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { HISTORY_TEXTS } from '../texts';
import { HISTORY_ICON_SYMBOL, HISTORY_KEY_SHORTCUT } from './constants';
import { getHistoryButtonClassName } from './utils';
import { getHistoryToggleAction } from '../utils/toggle';
import { selectIsPanelOpen, selectIsSheetOpen } from '../viewSlice';

/**
 * Renders the button « Historique » of the header, a toggle lit with `glow-cyan` while the history
 * shows. Where the history is a panel beside the body, it opens or closes the panel, and a press
 * with a pointer gives the focus back to the page, so that Enter stays `=` (#456); elsewhere it
 * opens the sheet, which closes itself. Its tooltip names its shortcut, H. Must be rendered inside a
 * react-redux `<Provider>`.
 */
export function HistoryButton() {
  const showsPanel = useMediaQuery(PANEL_LAYOUT_QUERY);
  const isPanelOpen = useAppSelector(selectIsPanelOpen);
  const isSheetOpen = useAppSelector(selectIsSheetOpen);
  const dispatch = useAppDispatch();
  const isOpen = showsPanel ? isPanelOpen : isSheetOpen;
  const { label, buttonTitle } = getTexts(HISTORY_TEXTS);

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const isPointerClick = event.detail !== KEYBOARD_CLICK_DETAIL;
    const leavesFocusToPage = showsPanel && isPointerClick;

    if (leavesFocusToPage) {
      event.currentTarget.blur();
    }

    // The open sheet covers this button: a press that finds it open is the second one of a double
    // press, while the sheet loads for the first time, and must not close it (#459).
    dispatch(getHistoryToggleAction({ showsPanel }));
  };

  return (
    <button
      type="button"
      className={getHistoryButtonClassName(isOpen)}
      aria-label={label}
      aria-pressed={isOpen}
      aria-keyshortcuts={HISTORY_KEY_SHORTCUT}
      title={buttonTitle}
      onClick={toggle}
    >
      <Icon symbol={HISTORY_ICON_SYMBOL} />
    </button>
  );
}
