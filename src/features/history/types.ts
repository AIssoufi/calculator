import type { ExpressionTerm } from '../calculator/types';
import type { ParticipantColor } from '../session/types';

/**
 * A term of the expression of a history entry: a number, a number `%` was applied to, or an
 * operator. The `=` that ends every calculation of the history is left out.
 */
export type HistoryTerm = Exclude<ExpressionTerm, { type: 'equals' }>;

/**
 * Who pressed `=` for a calculation of a shared session (T10b), whose initial the row of the
 * calculation shows, in their color (mockup Collab). The history keeps the initial, never the first
 * name of another participant (écart #269).
 */
export interface HistoryAuthor {
  /** Initial of the first name of the participant, one character in capitals. */
  initial: string;
  /** Color of the participant in the session. */
  color: ParticipantColor;
  /** Whether the participant was the person of this browser, whose row says « Vous ». */
  isSelf: boolean;
}

/**
 * How this browser records its calculations during a shared session: while the session is online,
 * it records each result that the session sends, whoever pressed `=`; while the connection is
 * lost, the calculations made here, with the author of this browser.
 */
export interface SessionRecording {
  /** The participant of this browser, which the calculations made here keep. */
  author: HistoryAuthor;
  /** Whether the session is online, so that it records the results rather than this browser. */
  isOnline: boolean;
}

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
  /**
   * Who pressed `=`, for a calculation of a shared session; left out for a calculation made alone,
   * and in a deletion mark.
   */
  author?: HistoryAuthor;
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
  /** Who pressed `=`, for a calculation of a shared session; none for a calculation made alone. */
  author?: HistoryAuthor;
}

/**
 * A calculation to add to the history, with the first name of who pressed `=` in a shared session,
 * which the screen shows while the session lives and the storage never keeps (écart #269).
 */
export interface NewHistoryEntry extends RecordedCalculation {
  /** First name of who pressed `=`; none for a calculation made alone, or made here offline. */
  authorName?: string;
}

/** What the local storage holds under the key of the history. */
export interface StoredHistory {
  /** Version of the format, which a later format can read to convert the entries. */
  version: number;
  /** Entries, deletion marks included. */
  entries: HistoryEntry[];
}

/** Body of `POST /api/history`: changes of the browser, each a whole entry or a deletion mark. */
export interface HistoryChangesRequest {
  /** Entries as the browser keeps them; the server stamps their update date itself (0018). */
  changes: HistoryEntry[];
}

/** Answer of `POST /api/history`. */
export interface HistoryWriteResponse {
  /** How many changes the server kept: a change that does not read is left out. */
  written: number;
}

/** Answer of `GET /api/history?since=`: the changes of the account since a stamp. */
export interface HistoryChangesResponse {
  /**
   * Entries changed since the stamp, deletion marks included, oldest change first, each with the
   * update date the server stamped.
   */
  entries: HistoryEntry[];
  /** Stamp to send as `since` next time: the last of `entries`, or the one sent when none. */
  cursor: number;
  /**
   * Whether `entries` is the whole history of the account, as for a first sync or a stamp older
   * than the purge of the deletion marks: the browser then drops the synced entries it does not
   * hold, whose marks it may have missed.
   */
  isFullHistory: boolean;
}

/**
 * A row of the history whose result « Réutiliser » puts back on the screen, with its full value
 * and its rounded mark.
 */
export type ReusedEntry = Pick<
  HistoryEntry,
  'id' | 'result' | 'resultFullValue' | 'isResultRounded'
>;
