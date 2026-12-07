import type { HistoryEntry } from '../types';

/** Parameters of {@link isEntryHidden}. */
interface IsEntryHiddenParams {
  /** Calculations the search finds, those the list shows. */
  foundEntries: readonly HistoryEntry[];
  /** Identifier of the calculation, or `null` for none. */
  id: string | null;
}

/**
 * Tells whether the search hides a calculation, such as the one whose note is being typed.
 *
 * @returns Whether the calculation is missing from those the search finds; `false` for none.
 */
export const isEntryHidden = ({ foundEntries, id }: IsEntryHiddenParams): boolean =>
  id !== null && !foundEntries.some(entry => entry.id === id);
