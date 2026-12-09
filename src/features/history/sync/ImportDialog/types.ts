import type { declineImport, importDeviceHistory, readImportOffer } from '../start';

/** The steps of the import: the question, the import that runs, the import done. */
export type ImportStep = 'ask' | 'busy' | 'done';

/**
 * What the dialog calls of the sync, which it loads on demand from the chunk of the client of the
 * Worker for the account (`account/api.ts`), where the sync runs.
 */
export interface ImportApi {
  /** Gives what the import offers. */
  readImportOffer: typeof readImportOffer;
  /** Adds the calculations of the device to the account history. */
  importDeviceHistory: typeof importDeviceHistory;
  /** Notes that the import was offered and declined. */
  declineImport: typeof declineImport;
}
