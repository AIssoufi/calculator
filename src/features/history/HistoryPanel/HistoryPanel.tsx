import { LazyChunk } from '../../../components/LazyChunk';
import { HISTORY_LABEL } from '../constants';
import { LazyHistoryContent } from '../HistoryContent';
import './HistoryPanel.css';

/**
 * Renders the panel of the history beside the body of the calculator, on the desktop (Main mockup):
 * a complementary landmark of `panel-width`, as high as `panel-height` or as the room left. Its
 * frame shows at once, so that the body never moves, and its content once loaded; a content that
 * fails to load leaves the frame empty until the panel opens again (journal J83). Must be rendered
 * inside a react-redux `<Provider>`, in the grid of the page (`App`).
 */
export function HistoryPanel() {
  return (
    <aside className="history-panel" aria-label={HISTORY_LABEL}>
      <LazyChunk chunk={LazyHistoryContent} />
    </aside>
  );
}
