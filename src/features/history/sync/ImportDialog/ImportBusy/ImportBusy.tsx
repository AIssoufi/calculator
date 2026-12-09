import { IMPORT_BUSY_LABEL, IMPORT_SKELETON_ROW_COUNT } from '../constants';
import { describeImportBusy } from '../utils';

/** The skeleton rows of the import that runs, as many as the mockup shows. */
const SKELETON_ROWS = Array.from({ length: IMPORT_SKELETON_ROW_COUNT }, (_, index) => index);

/** Props of {@link ImportBusy}. */
interface ImportBusyProps {
  /** How many calculations the import adds. @default 0 */
  entryCount?: number;
}

/**
 * Renders the import that runs (Import mockup): the spinner and « Import de 12 calculs… », then
 * two skeleton rows of one line each, as the capture draws them, in a region marked busy.
 */
export function ImportBusy({ entryCount = 0 }: ImportBusyProps) {
  return (
    <div className="history-import__busy" aria-busy="true" aria-label={IMPORT_BUSY_LABEL}>
      <p className="history-import__busy-line">
        <span className="e-spinner" />
        {describeImportBusy(entryCount)}
      </p>
      {SKELETON_ROWS.map(row => (
        <div key={row} className="history-import__skeleton">
          <div className="e-skel history-import__skeleton-line" />
        </div>
      ))}
    </div>
  );
}
