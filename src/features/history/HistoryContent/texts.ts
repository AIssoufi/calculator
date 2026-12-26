import type { TextsByLanguage } from '../../language/language';
import type { SyncFailure } from './utils';

/** Texts around the list of the history: its tools, its search, its footer and its sync banners. */
export interface HistoryContentTexts {
  /** Label of the button that deletes every calculation of the history. */
  clearAll: string;
  /** Name of the button that closes the sheet. */
  close: string;
  /** Name of the search field of the history. */
  searchLabel: string;
  /** Placeholder of the search field. */
  searchPlaceholder: string;
  /** Footer of the panel and of the sheet, while the history stays on the device. */
  localHistory: string;
  /**
   * Banners of a sync of the account history that failed (design system, « États de chargement »):
   * while the history shows nothing yet, then once it shows calculations or loaded once (#322).
   */
  syncFailures: Readonly<Record<SyncFailure, string>>;
  /** Its button, which syncs again. */
  retry: string;
}

/** Texts around the list of the history, « Tout effacer » and « Rechercher dans l'historique ». */
export const HISTORY_CONTENT_TEXTS: TextsByLanguage<HistoryContentTexts> = Object.freeze({
  fr: {
    clearAll: 'Tout effacer',
    close: 'Fermer',
    searchLabel: "Rechercher dans l'historique",
    searchPlaceholder: 'Rechercher un nombre ou une note',
    localHistory: 'Les calculs restent sur cet appareil.',
    syncFailures: Object.freeze({
      load: "Impossible de charger l'historique.",
      sync: 'Synchronisation impossible.'
    }),
    retry: 'Réessayer'
  },
  en: {
    clearAll: 'Clear all',
    close: 'Close',
    searchLabel: 'Search the history',
    searchPlaceholder: 'Search for a number or a note',
    localHistory: 'Calculations stay on this device.',
    syncFailures: Object.freeze({
      load: 'Could not load the history.',
      sync: 'Could not sync.'
    }),
    retry: 'Retry'
  }
});
