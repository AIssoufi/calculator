import { useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { reportHistoryUnavailable } from '../actions';
import { PANEL_LAYOUT_QUERY } from '../constants';
import { HistoryPanel } from '../HistoryPanel';
import { LazyHistorySheet } from '../HistorySheet';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { closeHistorySheet, selectIsPanelOpen, selectIsSheetOpen } from '../viewSlice';

/**
 * Renders the history where the layout of the page puts it (design system README, « Largeurs
 * d'écran »): the panel beside the body while it is open, wider than `bp-wide` and higher than
 * `bp-short`; elsewhere the sheet, while it is open. A sheet left open when the window grows to
 * the panel closes, and so does a sheet that fails to load, which stays unavailable until the page
 * reloads (journal J83): the toast « Historique indisponible · Recharger » says so (Q48). Must be
 * rendered inside a react-redux `<Provider>`, in the grid of the page.
 */
export function History() {
  const showsPanel = useMediaQuery(PANEL_LAYOUT_QUERY);
  const isPanelOpen = useAppSelector(selectIsPanelOpen);
  const isSheetOpen = useAppSelector(selectIsSheetOpen);
  const dispatch = useAppDispatch();
  const isSheetLeftOpen = showsPanel && isSheetOpen;

  useEffect(() => {
    if (isSheetLeftOpen) {
      dispatch(closeHistorySheet());
    }
  }, [dispatch, isSheetLeftOpen]);

  if (showsPanel) {
    return isPanelOpen ? <HistoryPanel /> : null;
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
