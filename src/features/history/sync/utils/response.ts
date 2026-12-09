import type { HistoryChangesResponse, HistoryEntry } from '../../types';
import { isRecord, toHistoryEntry } from '../../utils/parse';

/** Tells whether a value is a stamp of the server: a whole number of milliseconds, 0 or more. */
const isStamp = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

/**
 * Reads the answer of `GET /api/history`: the entries that read, each identifier once, the last
 * version kept, as the readers of the local storage take them.
 *
 * @param body - The JSON of the answer, of any shape.
 * @returns The changes; `null` for an answer without a list of entries, a valid cursor or the
 * mark of the whole history, which the sync then counts as a failure.
 * @example
 * parseChangesResponse({ entries: [], cursor: 0, isFullHistory: true });
 * // { entries: [], cursor: 0, isFullHistory: true }
 */
export const parseChangesResponse = (body: unknown): HistoryChangesResponse | null => {
  if (!isRecord(body)) {
    return null;
  }

  const { entries, cursor, isFullHistory } = body;
  const isReadable =
    Array.isArray(entries) && isStamp(cursor) && typeof isFullHistory === 'boolean';

  if (!isReadable) {
    return null;
  }

  const byId = new Map<string, HistoryEntry>();

  for (const value of entries) {
    const entry = toHistoryEntry(value);

    if (entry !== null) {
      byId.delete(entry.id);
      byId.set(entry.id, entry);
    }
  }

  return { entries: [...byId.values()], cursor, isFullHistory };
};

/**
 * Reads the answer of `POST /api/history`.
 *
 * @param body - The JSON of the answer, of any shape.
 * @returns How many changes the server kept; `null` for another answer.
 * @example
 * parseWriteResponse({ written: 3 }); // 3
 */
export const parseWriteResponse = (body: unknown): number | null => {
  const written = isRecord(body) ? body.written : null;

  return isStamp(written) ? written : null;
};
