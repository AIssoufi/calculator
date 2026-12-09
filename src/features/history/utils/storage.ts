import {
  CLOSED_PANEL_VALUE,
  HISTORY_PANEL_STORAGE_KEY,
  HISTORY_STORAGE_KEY,
  HISTORY_STORAGE_VERSION,
  OPEN_PANEL_VALUE
} from '../constants';
import type { HistoryEntry, HistoryStorage, StoredHistory } from '../types';
import { capEntries, purgeDeletionMarks, sortNewestFirst } from './entries';
import { isRecord, toHistoryEntry } from './parse';

/** Parameters of {@link readHistory}. */
interface ReadHistoryParams {
  /** Storage to read, or `null` when the browser gives none. */
  storage: HistoryStorage | null;
  /** Current time, in milliseconds since the epoch, which ages the deletion marks. */
  now: number;
}

/** Parameters of {@link parseHistory}. */
interface ParseHistoryParams {
  /** Text the storage holds under the key of the history; any other value gives no entry. */
  text: unknown;
  /** Current time, in milliseconds since the epoch, which ages the deletion marks. */
  now: number;
}

/** Parameters of {@link writeHistory}. */
interface WriteHistoryParams {
  /** Storage to write, or `null` when the browser gives none. */
  storage: HistoryStorage | null;
  /** Entries to keep, deletion marks included. */
  entries: readonly HistoryEntry[];
}

/** Parses the text of the storage into an object; `null` for anything else. */
const parseStoredRecord = (text: unknown): Record<string, unknown> | null => {
  if (typeof text !== 'string') {
    return null;
  }

  try {
    const stored: unknown = JSON.parse(text);

    return isRecord(stored) ? stored : null;
  } catch {
    return null;
  }
};

/**
 * Tells whether the storage holds the history in a newer format than this version of the app
 * reads, as a tab left open from before an update of the format or a rollback would find it: the
 * app then writes nothing over it.
 *
 * @param text - Text the storage holds under the key of the history.
 * @returns Whether its version is higher than `HISTORY_STORAGE_VERSION`.
 */
export const isNewerHistoryFormat = (text: unknown): boolean => {
  const version = parseStoredRecord(text)?.version;

  return typeof version === 'number' && version > HISTORY_STORAGE_VERSION;
};

/**
 * Reads the history from the text of the storage: the valid entries, each identifier once, newest
 * first, without the deletion marks older than 30 days and capped to 500 shown entries.
 *
 * @returns The entries; none for an empty, unparsable or unknown text, or another version.
 */
export const parseHistory = ({ text, now }: ParseHistoryParams): HistoryEntry[] => {
  const stored = parseStoredRecord(text);
  const storedEntries = stored?.entries;
  const isKnownFormat = stored?.version === HISTORY_STORAGE_VERSION && Array.isArray(storedEntries);

  if (!isKnownFormat) {
    return [];
  }

  const seenIds = new Set<string>();
  const entries = storedEntries.flatMap(value => {
    const entry = toHistoryEntry(value);

    if (entry === null || seenIds.has(entry.id)) {
      return [];
    }

    seenIds.add(entry.id);
    return [entry];
  });

  const kept = purgeDeletionMarks({ entries: sortNewestFirst(entries), now });

  return [...capEntries({ entries: kept })];
};

/**
 * Reads the text the storage holds under the key of the history.
 *
 * @param storage - Storage to read, or `null` when the browser gives none.
 * @returns The text; `null` when there is none, or when the storage is missing or refused.
 */
export const readHistoryText = (storage: HistoryStorage | null): string | null => {
  try {
    return storage?.getItem(HISTORY_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
};

/**
 * Reads the history from the storage. A storage that is missing, refused by the browser or holds
 * unreadable data gives an empty history, so the calculator always works.
 *
 * @returns The entries, newest first, deletion marks included.
 */
export const readHistory = ({ storage, now }: ReadHistoryParams): HistoryEntry[] =>
  parseHistory({ text: readHistoryText(storage), now });

/**
 * Writes the history to the storage. A storage that is missing, full or refused by the browser
 * keeps what it held: the history of the visit stays in memory, and the calculator works on.
 *
 * @returns The text written, or `null` when the storage refused it.
 */
export const writeHistory = ({ storage, entries }: WriteHistoryParams): string | null => {
  if (!storage) {
    return null;
  }

  const stored: StoredHistory = { version: HISTORY_STORAGE_VERSION, entries: [...entries] };
  const text = JSON.stringify(stored);

  try {
    storage.setItem(HISTORY_STORAGE_KEY, text);
    return text;
  } catch {
    return null;
  }
};

/**
 * Gives the local storage of the browser, whose mere reading throws where the user blocks the
 * storage of sites.
 *
 * @param scope - Where to read `localStorage`. Defaults to the global scope.
 * @returns The storage, or `null` when the browser has none or refuses it.
 */
export const getLocalStorage = (
  scope: { localStorage?: HistoryStorage } = globalThis
): HistoryStorage | null => {
  try {
    return scope.localStorage ?? null;
  } catch {
    return null;
  }
};

/**
 * Reads whether the panel of the desktop is open: open unless the user closed it (J14). A storage
 * that is missing or refused gives an open panel.
 *
 * @param storage - Storage to read, or `null` when the browser gives none.
 * @returns Whether the panel opens with the page.
 */
export const readPanelOpen = (storage: HistoryStorage | null): boolean => {
  try {
    return storage?.getItem(HISTORY_PANEL_STORAGE_KEY) !== CLOSED_PANEL_VALUE;
  } catch {
    return true;
  }
};

/** Parameters of {@link writePanelOpen}. */
interface WritePanelOpenParams {
  /** Storage to write, or `null` when the browser gives none. */
  storage: HistoryStorage | null;
  /** Whether the panel is open. */
  isOpen: boolean;
}

/**
 * Keeps whether the panel of the desktop is open, for the next visit (J14). A storage that is
 * missing, full or refused keeps the choice for the visit only.
 *
 * @returns Whether the choice was written.
 */
export const writePanelOpen = ({ storage, isOpen }: WritePanelOpenParams): boolean => {
  try {
    storage?.setItem(HISTORY_PANEL_STORAGE_KEY, isOpen ? OPEN_PANEL_VALUE : CLOSED_PANEL_VALUE);
    return storage !== null;
  } catch {
    return false;
  }
};
