import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { HISTORY_LABEL, PANEL_LAYOUT_QUERY } from '../constants';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { HISTORY_ICON_PATH } from './constants';
import { getHistoryButtonClassName } from './utils';
import {
  openHistorySheet,
  selectIsPanelOpen,
  selectIsSheetOpen,
  toggleHistoryPanel
} from '../viewSlice';

/**
 * Renders the button « Historique » of the header, a toggle lit with `glow-cyan` while the history
 * shows. Where the history is a panel beside the body, it opens or closes the panel; elsewhere it
 * opens the sheet, which closes itself. Must be rendered inside a react-redux `<Provider>`.
 */
export function HistoryButton() {
  const showsPanel = useMediaQuery(PANEL_LAYOUT_QUERY);
  const isPanelOpen = useAppSelector(selectIsPanelOpen);
  const isSheetOpen = useAppSelector(selectIsSheetOpen);
  const dispatch = useAppDispatch();
  const isOpen = showsPanel ? isPanelOpen : isSheetOpen;

  const toggle = () => {
    dispatch(showsPanel ? toggleHistoryPanel() : openHistorySheet());
  };

  return (
    <button
      type="button"
      className={getHistoryButtonClassName(isOpen)}
      aria-label={HISTORY_LABEL}
      aria-pressed={isOpen}
      title={HISTORY_LABEL}
      onClick={toggle}
    >
      <Icon path={HISTORY_ICON_PATH} />
    </button>
  );
}
