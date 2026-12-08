import type { ExpressionTerm } from '../calculator/types';

/**
 * A term of the expression of a history entry: a number, a number `%` was applied to, or an
 * operator. The `=` that ends every calculation of the history is left out.
 */
export type HistoryTerm = Exclude<ExpressionTerm, { type: 'equals' }>;

/**
 * A calculation of the history, with the fields of decision 0018, which the sync of the history
 * (T11b) sends as they are. The numbers are kept as the engine writes them and the dates in
 * milliseconds since the epoch: the screen formats them in French when it shows them.
 */
export interface HistoryEntry {
  /** Identifier made by the browser with `crypto.randomUUID()`, kept once the entry is synced. */
  id: string;
  /**
   * Terms of the calculation, without its `=`, as in `1250 × 12 %`, a number taken from a rounded
   * result with its full value (Q59) and its rounded mark (#182); none in a deletion mark.
   */
  expression: HistoryTerm[];
  /** Result, as the engine writes it, such as `'150'` or `'-0.5'`; `''` in a deletion mark. */
  result: string;
  /**
   * Full value of the result when `result` rounds it, as JavaScript writes it with up to 17
   * significant digits, such as `'0.3333333333333333'`, which « Réutiliser » puts back (#182);
   * left out otherwise.
   */
  resultFullValue?: string;
  /**
   * Whether the result is rounded, as the engine knew it, which « Réutiliser » puts back with it
   * (#182). Left out in a deletion mark, and in an entry kept before #182: « Réutiliser » then
   * reads its result from its writing, and each number of its expression is read as its link
   * read it then.
   */
  isResultRounded?: boolean;
  /** Note of the user, at most 60 characters; `''` when the entry has none. */
  note: string;
  /**
   * Whether the entry is pinned: it then shows in the « Épinglés » group and is never capped;
   * `false` in a deletion mark.
   */
  pinned: boolean;
  /** When the calculation was made, in milliseconds since the epoch. */
  createdAt: number;
  /** When the entry last changed: its note, its pin or its deletion. */
  updatedAt: number;
  /**
   * When the entry was deleted, in milliseconds since the epoch, or `null` while it is shown: a
   * deletion is a mark, which syncs like any other change (0018). A mark keeps only the
   * identifier and the dates of the entry, so that nothing deleted stays in the storage.
   */
  deletedAt: number | null;
}

/**
 * The methods of the Web Storage API that the history uses, written out rather than picked from
 * `Storage`, so that the Worker, which has no DOM, can read the types of the history.
 */
export interface HistoryStorage {
  /** Reads the value of a key, `null` when the storage holds none. */
  getItem(key: string): string | null;
  /** Writes the value of a key. */
  setItem(key: string, value: string): void;
}

/** A calculation to add to the history, before it gets its identifier and its dates. */
export interface RecordedCalculation {
  /** Terms of the calculation, without its `=`. */
  expression: HistoryTerm[];
  /** Result, as the engine writes it. */
  result: string;
  /** Full value of the result when `result` rounds it; left out otherwise. */
  resultFullValue?: string;
  /** Whether the result is rounded, as the engine knew it. Defaults to `false`. */
  isResultRounded?: boolean;
  /**
   * Note of the calculation, such as the one a shared link carries, which the entry keeps cleaned
   * as a typed note is; none when it is left out.
   */
  note?: string;
}

/** What the local storage holds under the key of the history. */
export interface StoredHistory {
  /** Version of the format, which a later format can read to convert the entries. */
  version: number;
  /** Entries, deletion marks included. */
  entries: HistoryEntry[];
}

/**
 * A row of the history whose result « Réutiliser » puts back on the screen, with its full value
 * and its rounded mark.
 */
export type ReusedEntry = Pick<
  HistoryEntry,
  'id' | 'result' | 'resultFullValue' | 'isResultRounded'
>;
