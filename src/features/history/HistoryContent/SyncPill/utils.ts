import type { SyncStatus } from '../../sync/view';

/** What the pill of the sync shows. */
export interface SyncPillContent {
  /** The classes of the pill: the pill of the design system and the variant of its state. */
  className: string;
  /** Its text. */
  text: string;
}

/** Parameters of {@link describeSyncPill}. */
export interface DescribeSyncPillParams {
  /** Where the sync stands. */
  status?: SyncStatus;
  /** How many calculations wait for the server. @default 0 */
  pendingCount?: number;
}

/**
 * Gives the pill of the sync of the account history (design system, « Comptes et
 * synchronisation »): « Synchronisé », « Synchronisation… », or « Hors ligne · 3 en attente », with
 * the count only while calculations wait. A sync that failed has no pill: the banner « Impossible
 * de charger l'historique. » says so.
 *
 * @returns The pill, or `null` when none shows.
 * @example
 * describeSyncPill({ status: 'offline', pendingCount: 3 });
 * // { className: 'e-pill e-pill--offline', text: 'Hors ligne · 3 en attente' }
 */
export const describeSyncPill = ({
  status,
  pendingCount = 0
}: DescribeSyncPillParams): SyncPillContent | null => {
  switch (status) {
    case 'synced':
      return { className: 'e-pill e-pill--live', text: 'Synchronisé' };
    case 'syncing':
      return { className: 'e-pill e-pill--sync', text: 'Synchronisation…' };
    case 'offline': {
      const hasPendingEntries = Number.isFinite(pendingCount) && pendingCount > 0;

      return {
        className: 'e-pill e-pill--offline',
        text: hasPendingEntries
          ? `Hors ligne · ${Math.floor(pendingCount)} en attente`
          : 'Hors ligne'
      };
    }
    default:
      return null;
  }
};
