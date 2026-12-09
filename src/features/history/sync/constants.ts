/** Version of the format of the state of the sync in the local storage. */
export const SYNC_STORAGE_VERSION = 1;

/** Stamp of a browser that never received the history of the account: it asks for all of it. */
export const INITIAL_CURSOR = 0;

/** Headers of a request that reads JSON. */
export const READ_JSON_HEADERS = { Accept: 'application/json' };

/** Headers of a request that sends JSON, which the Worker requires (415 otherwise). */
export const SEND_JSON_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json'
};

/** Status of an answer of the Worker to a request without a session. */
export const UNAUTHORIZED_STATUS = 401;

/**
 * Key of the local storage under which the history of the device waits while an account is signed
 * in: the account history takes the key of the history, and the history of the device comes back
 * at the sign-out (« Sans import, ces calculs restent sur cet appareil et ne sont pas effacés. »).
 */
export const DEVICE_HISTORY_STORAGE_KEY = 'calculator.deviceHistory';

/** Key of the local storage that tells that the import was offered on this device already. */
export const IMPORT_OFFERED_STORAGE_KEY = 'calculator.historyImportOffered';

/** Value of {@link IMPORT_OFFERED_STORAGE_KEY} once the import was offered. */
export const IMPORT_OFFERED_VALUE = '1';

/**
 * Milliseconds a change of the user waits before it leaves, each new change starting the wait
 * again, so that a run of changes leaves in one request.
 */
export const SYNC_DELAY_MS = 1000;
