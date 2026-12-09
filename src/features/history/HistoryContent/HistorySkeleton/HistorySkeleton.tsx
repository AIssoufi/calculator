import '../../../../styles/loading.css';
import './HistorySkeleton.css';

/** How many skeleton rows the history shows while it loads (Loading mockup). */
const SKELETON_ROW_COUNT = 4;

/** The skeleton rows, each its own width in the stylesheet. */
const SKELETON_ROWS = Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => index);

/**
 * Renders the history of the account while it loads (Loading mockup): skeletons in the shape of
 * the search, of the heading of a day and of four rows, one line each as the capture draws them,
 * shown only after `dur-skeleton-delay`, so that a quick load never flashes them. Hidden from
 * assistive technologies: the history says it is busy.
 */
export function HistorySkeleton() {
  return (
    <div className="history-skeleton" aria-hidden="true">
      <div className="e-skel history-skeleton__search" />
      <div className="e-skel history-skeleton__heading" />
      <div className="history-skeleton__rows">
        {SKELETON_ROWS.map(row => (
          <div key={row} className="e-hist-item history-skeleton__row">
            <div className="e-skel history-skeleton__line" />
          </div>
        ))}
      </div>
    </div>
  );
}
