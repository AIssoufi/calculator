import type { TextsByLanguage } from '../../../language/language';

/** Texts of the pill of the sync of the account history. */
export interface SyncPillTexts {
  /** Text of the pill once the server holds every calculation. */
  synced: string;
  /** Text of the pill while the sync runs. */
  syncing: string;
  /** Text of the pill while the device is offline, without a count. */
  offline: string;
  /** Builds the text of the pill while the device is offline, with the count of what waits. */
  formatPending: (count: number) => string;
}

/** Texts of the pill, « Synchronisé » then « Hors ligne · 3 en attente ». */
export const SYNC_PILL_TEXTS: TextsByLanguage<SyncPillTexts> = Object.freeze({
  fr: {
    synced: 'Synchronisé',
    syncing: 'Synchronisation…',
    offline: 'Hors ligne',
    formatPending: count => `Hors ligne · ${count} en attente`
  },
  en: {
    synced: 'Synced',
    syncing: 'Syncing…',
    offline: 'Offline',
    formatPending: count => `Offline · ${count} pending`
  }
});
