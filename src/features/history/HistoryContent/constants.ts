import type { SyncFailure } from './utils';

/** Label of the button that deletes every calculation of the history. */
export const CLEAR_ALL_LABEL = 'Tout effacer';

/** Name of the button that closes the sheet. */
export const CLOSE_LABEL = 'Fermer';

/** Name of the search field of the history. */
export const SEARCH_LABEL = "Rechercher dans l'historique";

/** Placeholder of the search field. */
export const SEARCH_PLACEHOLDER = 'Rechercher un nombre ou une note';

/** Footer of the panel and of the sheet, while the history stays on the device. */
export const LOCAL_HISTORY_TEXT = 'Les calculs restent sur cet appareil.';

/** `x`: the button that closes a sheet. */
export const CLOSE_ICON_PATH = 'M18 6 6 18M6 6l12 12';

/**
 * Banners of a sync of the account history that failed (design system, « États de chargement »):
 * while the history shows nothing yet, then once it shows calculations or loaded once (#322).
 */
export const SYNC_FAILURE_TEXTS: Readonly<Record<SyncFailure, string>> = Object.freeze({
  load: "Impossible de charger l'historique.",
  sync: 'Synchronisation impossible.'
});

/** Its button, which syncs again. */
export const RETRY_LABEL = 'Réessayer';
