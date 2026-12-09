/** Key of the local storage under which the state of the sync of the account history is kept. */
export const SYNC_STORAGE_KEY = 'calculator.historySync';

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
