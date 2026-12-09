/**
 * Key of the local storage that keeps the JSON text of the settings this browser last agreed on
 * with the account: absent before its first sync, and once the sync of the settings turns off.
 */
export const SYNCED_SETTINGS_STORAGE_KEY = 'calculator.settingsSynced';

/**
 * The toast once the Worker could not turn the sync of the settings on or off, in the form of
 * « Prénom non enregistré ».
 */
export const SETTINGS_SYNC_FAILED_TOAST = 'Réglage non enregistré';
