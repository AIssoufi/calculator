import { ENGINE_NUMBER_PATTERN } from '../../calculator/constants';
import { markAsRead, readFullValue } from '../../calculator/fullValue';
import type { ExpressionNumber } from '../../calculator/types';
import { isOperator } from '../../calculator/utils';
import {
  CLOSED_PANEL_VALUE,
  HISTORY_PANEL_STORAGE_KEY,
  HISTORY_STORAGE_KEY,
  HISTORY_STORAGE_VERSION,
  OPEN_PANEL_VALUE
} from '../constants';
import type {
  HistoryEntry,
  HistoryStorage,
  HistoryTerm,
  RecordedCalculation,
  StoredHistory
} from '../types';
import { toHistoryAuthor } from './author';
import {
  capEntries,
  cleanNote,
  createDeletionMark,
  purgeDeletionMarks,
  sortNewestFirst
} from './entries';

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

/** The fields of a number as the storage keeps them, written by this app or altered by hand. */
interface StoredNumberFields {
  /** Number as the screen shows it, as the engine writes it. */
  value: string;
  /** Full value, any value until it is checked. */
  fullValue?: unknown;
  /** Rounded mark, any value until it is checked. */
  isRounded?: unknown;
}

/** Parameters of {@link toStoredResult}. */
interface StoredResultParams {
  /** Result, as the engine writes it. */
  result: string;
  /** Full value of the result, any value until it is checked. */
  resultFullValue: unknown;
  /** Rounded mark of the result, any value until it is checked. */
  isResultRounded: unknown;
  /** Terms of the calculation, already read. */
  expression: HistoryTerm[];
}

/** What {@link toStoredResult} reads: the terms, and the full value and the mark of the result. */
type StoredResult = Pick<HistoryEntry, 'expression' | 'resultFullValue' | 'isResultRounded'>;

/** Tells whether a value is an object whose fields can be read. */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Tells whether a value is a number as the engine writes it, such as `'-1250.75'`. */
const isEngineNumber = (value: unknown): value is string =>
  typeof value === 'string' && ENGINE_NUMBER_PATTERN.test(value);

/** Tells whether a value is a date in milliseconds since the epoch. */
const isTimestamp = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/**
 * Reads a number as the storage keeps it: its text, its full value only when it is one the screen
 * shows rounded as the text, and its rounded mark only when it is `true`. A number kept before
 * #149 has no full value, and one kept before #182 no mark: it stays as it is.
 */
const toStoredNumber = ({ value, fullValue, isRounded }: StoredNumberFields): ExpressionNumber => {
  const readValue = readFullValue({ value, fullValue });
  const number = readValue === undefined ? { value } : { value, fullValue: readValue };

  return isRounded === true ? { ...number, isRounded } : number;
};

/**
 * Reads a term of an expression; `null` for anything else, an `=` included. A number keeps its
 * full value and its rounded mark as {@link toStoredNumber} reads them.
 */
const toHistoryTerm = (value: unknown): HistoryTerm | null => {
  if (!isRecord(value)) {
    return null;
  }

  if (value.type === 'operator') {
    return isOperator(value.operator) ? { type: 'operator', operator: value.operator } : null;
  }

  const isNumberTerm = value.type === 'number' || value.type === 'percent';

  if (!isNumberTerm || !isEngineNumber(value.value)) {
    return null;
  }

  const type = value.type === 'percent' ? 'percent' : 'number';
  const { fullValue, isRounded } = value;

  return { type, ...toStoredNumber({ value: value.value, fullValue, isRounded }) };
};

/**
 * Gives a term of an entry kept before #182, whose numbers have no rounded mark, the mark its link
 * read it with then, so that its link gives the same result as before.
 */
const markTermAsRead = (term: HistoryTerm): HistoryTerm =>
  term.type === 'operator' ? term : { ...term, ...markAsRead(term) };

/** Reads the terms of an expression; `null` unless it is a list of valid terms, at least one. */
const toExpression = (value: unknown): HistoryTerm[] | null => {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const terms = value.map(toHistoryTerm);
  const hasInvalidTerm = terms.some(term => term === null);

  return hasInvalidTerm ? null : (terms as HistoryTerm[]);
};

/**
 * Reads the result of an entry, with its full value and its rounded mark. An entry kept before
 * #182 has no mark: its result keeps none, so that « Réutiliser » reads it from its writing, and
 * its numbers get the mark their link read them with ({@link markTermAsRead}).
 */
const toStoredResult = ({
  result,
  resultFullValue,
  isResultRounded,
  expression
}: StoredResultParams): StoredResult => {
  if (typeof isResultRounded !== 'boolean') {
    return { expression: expression.map(markTermAsRead) };
  }

  const { fullValue } = toStoredNumber({ value: result, fullValue: resultFullValue });

  return fullValue === undefined
    ? { expression, isResultRounded }
    : { expression, resultFullValue: fullValue, isResultRounded };
};

/**
 * Reads a calculation as JSON gives it, from the storage or from a shared session: its terms, its
 * result, and the full value and the rounded mark of its result. A calculation without the mark,
 * kept before #182, reads as it did then (see {@link toStoredResult}).
 *
 * @param value - Any value, from parsed JSON.
 * @returns The calculation, without note nor author; `null` when a term or the result is invalid.
 * @example
 * toRecordedCalculation({ expression: [{ type: 'number', value: '12' }], result: '12' });
 * // { expression: [{ type: 'number', value: '12' }], result: '12' }
 * toRecordedCalculation({ expression: [], result: '12' }); // null
 */
export const toRecordedCalculation = (value: unknown): RecordedCalculation | null => {
  if (!isRecord(value)) {
    return null;
  }

  const { result } = value;
  const expression = toExpression(value.expression);

  if (expression === null || !isEngineNumber(result)) {
    return null;
  }

  const storedResult = toStoredResult({
    result,
    resultFullValue: value.resultFullValue,
    isResultRounded: value.isResultRounded,
    expression
  });

  return { result, ...storedResult };
};

/**
 * Reads an entry of the history from the storage, written by this app or altered by hand.
 *
 * A deletion mark is read with its identifier and its dates only, whatever else it holds. An entry
 * kept before #182, without the rounded mark of its result, reads as it did then (see
 * {@link toStoredResult}). An author that does not read is left out, the
 * calculation kept.
 *
 * @param value - Any value, from the parsed JSON of the storage.
 * @returns The entry, its note cut to 60 characters; `null` when a field is missing or invalid.
 */
export const toHistoryEntry = (value: unknown): HistoryEntry | null => {
  if (!isRecord(value)) {
    return null;
  }

  const { id, note, pinned, createdAt, updatedAt, deletedAt } = value;
  const hasValidIdentity =
    typeof id === 'string' && id !== '' && isTimestamp(createdAt) && isTimestamp(updatedAt);

  if (!hasValidIdentity) {
    return null;
  }

  if (isTimestamp(deletedAt)) {
    return createDeletionMark({ id, createdAt, deletedAt });
  }

  const calculation = toRecordedCalculation(value);
  const hasValidCalculation =
    deletedAt === null &&
    calculation !== null &&
    typeof note === 'string' &&
    typeof pinned === 'boolean';

  if (!hasValidCalculation) {
    return null;
  }

  const author = toHistoryAuthor(value.author);

  return {
    id,
    ...calculation,
    ...(author === null ? {} : { author }),
    note: cleanNote(note),
    pinned,
    createdAt,
    updatedAt,
    deletedAt
  };
};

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
