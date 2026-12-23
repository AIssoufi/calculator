import { useEffect, type ReactNode } from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { LazyExplanation } from '../../explanation/lazy';
import { reportHistoryUnavailable } from '../actions';
import { PANEL_LAYOUT_QUERY } from '../constants';
import { HistoryPanel } from '../HistoryPanel';
import { LazyHistorySheet } from '../HistorySheet';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import {
  closeHistorySheet,
  selectExplanation,
  selectIsPanelOpen,
  selectIsSheetOpen
} from '../viewSlice';

/** Props of {@link History}. */
interface HistoryProps {
  /**
   * Shown in place of the history panel, while it is open, such as « Historique de la session »
   * of a shared session. The history panel by default.
   */
  panel?: ReactNode;
}

/**
 * Renders the history where the layout of the page puts it (design system README, « Largeurs
 * d'écran »): the panel beside the body while it is open, wider than `bp-wide` and higher than
 * `bp-short`; elsewhere the sheet, while it is open. A sheet left open when the window grows to
 * the panel closes, and so does a sheet that fails to load, which stays unavailable until the page
 * reloads (journal J83): the toast « Historique indisponible · Recharger » says so (Q48). A shared
 * session puts its own panel in place of the history panel, and the explanation of the order of the
 * operations takes the place of the history, panel or sheet, while it is open (#413). Must be
 * rendered inside a react-redux `<Provider>`, in the grid of the page.
 */
export function History({ panel }: HistoryProps) {
  const showsPanel = useMediaQuery(PANEL_LAYOUT_QUERY);
  const isPanelOpen = useAppSelector(selectIsPanelOpen);
  const isSheetOpen = useAppSelector(selectIsSheetOpen);
  const isExplanationOpen = useAppSelector(selectExplanation) !== null;
  const dispatch = useAppDispatch();
  const isSheetLeftOpen = showsPanel && isSheetOpen;

  useEffect(() => {
    if (isSheetLeftOpen) {
      dispatch(closeHistorySheet());
    }
  }, [dispatch, isSheetLeftOpen]);

  if (isExplanationOpen) {
    return <LazyChunk chunk={LazyExplanation} />;
  }

  if (showsPanel) {
    return isPanelOpen ? (panel ?? <HistoryPanel />) : null;
  }

  if (!isSheetOpen) {
    return null;
  }

  const reportFailure = () => {
    // The sheet closes first: closing it hides the toast it showed (J87), which would be this one.
    dispatch(closeHistorySheet());
    dispatch(reportHistoryUnavailable());
  };

  return <LazyChunk chunk={LazyHistorySheet} onError={reportFailure} />;
}
