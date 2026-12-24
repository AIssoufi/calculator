import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { HISTORY_LABEL, PANEL_LAYOUT_QUERY } from '../constants';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { HISTORY_BUTTON_TITLE, HISTORY_ICON_SYMBOL, HISTORY_KEY_SHORTCUT } from './constants';
import { getHistoryButtonClassName } from './utils';
import { getHistoryToggleAction } from '../utils/toggle';
import { selectIsPanelOpen, selectIsSheetOpen } from '../viewSlice';

/**
 * Renders the button « Historique » of the header, a toggle lit with `glow-cyan` while the history
 * shows. Where the history is a panel beside the body, it opens or closes the panel; elsewhere it
 * opens the sheet, which closes itself. Its tooltip names its shortcut, H. Must be rendered inside a
 * react-redux `<Provider>`.
 */
export function HistoryButton() {
  const showsPanel = useMediaQuery(PANEL_LAYOUT_QUERY);
  const isPanelOpen = useAppSelector(selectIsPanelOpen);
  const isSheetOpen = useAppSelector(selectIsSheetOpen);
  const dispatch = useAppDispatch();
  const isOpen = showsPanel ? isPanelOpen : isSheetOpen;

  const toggle = () => {
    // The open sheet covers this button: a press that finds it open is the second one of a double
    // press, while the sheet loads for the first time, and must not close it (#459).
    dispatch(getHistoryToggleAction({ showsPanel }));
  };

  return (
    <button
      type="button"
      className={getHistoryButtonClassName(isOpen)}
      aria-label={HISTORY_LABEL}
      aria-pressed={isOpen}
      aria-keyshortcuts={HISTORY_KEY_SHORTCUT}
      title={HISTORY_BUTTON_TITLE}
      onClick={toggle}
    >
      <Icon symbol={HISTORY_ICON_SYMBOL} />
    </button>
  );
}
