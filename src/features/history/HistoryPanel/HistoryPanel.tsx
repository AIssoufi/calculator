import { useAppDispatch } from '../../../app/hooks';
import { LazyChunk } from '../../../components/LazyChunk';
import { getTexts } from '../../language/language';
import { reportHistoryUnavailable } from '../actions';
import { HISTORY_PANEL_CLASS } from '../constants';
import { LazyHistoryContent } from '../HistoryContent';
import { HISTORY_TEXTS } from '../texts';
import './HistoryPanel.css';

/**
 * Renders the panel of the history beside the body of the calculator, on the desktop (Main mockup):
 * a complementary landmark of `panel-width`, as high as `panel-height` or as the room left. Its
 * frame shows at once, so that the body never moves, and its content once loaded; a content that
 * fails to load leaves the frame empty until the page reloads, and the toast « Historique
 * indisponible · Recharger » says so. Must be rendered inside a react-redux `<Provider>`, in the
 * grid of the page (`App`).
 */
export function HistoryPanel() {
  const dispatch = useAppDispatch();

  return (
    <aside className={HISTORY_PANEL_CLASS} aria-label={getTexts(HISTORY_TEXTS).label}>
      <LazyChunk chunk={LazyHistoryContent} onError={() => dispatch(reportHistoryUnavailable())} />
    </aside>
  );
}
