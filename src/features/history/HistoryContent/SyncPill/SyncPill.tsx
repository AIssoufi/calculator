import type { SyncStatus } from '../../sync/view';
import { describeSyncPill } from './utils';
import '../../../../styles/pills.css';

/** Props of {@link SyncPill}. */
interface SyncPillProps {
  /** Where the sync stands; without one, nothing shows. */
  status?: SyncStatus;
  /** How many calculations wait for the server. @default 0 */
  pendingCount?: number;
}

/**
 * Renders the pill of the sync of the account history, in the header of the history (design
 * system, « Comptes et synchronisation », I12): « Synchronisé », « Synchronisation… » or « Hors
 * ligne · 3 en attente ». Renders nothing for a sync that failed, which a banner tells, or without
 * a state. Not announced: the lists of changes would talk at each calculation.
 */
export function SyncPill({ status, pendingCount = 0 }: SyncPillProps) {
  const pill = describeSyncPill({ status, pendingCount });

  if (!pill) {
    return null;
  }

  return <span className={pill.className}>{pill.text}</span>;
}
