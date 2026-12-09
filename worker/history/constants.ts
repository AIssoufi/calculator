/** The methods of `/api/history`: `GET` gives the changes, `POST` receives them. */
export const HISTORY_METHODS: readonly string[] = Object.freeze(['GET', 'POST']);

/** The methods of the export of the history. */
export const EXPORT_METHODS: readonly string[] = Object.freeze(['GET', 'HEAD']);

/** The status of a request of the history without a session: the user is signed out. */
export const UNAUTHORIZED_STATUS = 401;

/** The status of a body of `POST /api/history` that does not read. */
export const BAD_REQUEST_STATUS = 400;

/** The status of a method that a route of the history does not answer. */
export const METHOD_NOT_ALLOWED_STATUS = 405;

/** The status of a body of `POST /api/history` larger than {@link MAX_REQUEST_BYTES}. */
export const PAYLOAD_TOO_LARGE_STATUS = 413;

/** The status of a `POST /api/history` whose body is not JSON. */
export const UNSUPPORTED_MEDIA_TYPE_STATUS = 415;

/**
 * Most bytes of a body of `POST /api/history`: 100 changes, each with a long calculation, its
 * note and its author, stay far below it.
 */
export const MAX_REQUEST_BYTES = 1_048_576;

/**
 * Most characters of the identifier of an entry: `crypto.randomUUID()` writes 36, so the server
 * refuses the long texts a script could send as identifiers.
 */
export const MAX_ENTRY_ID_LENGTH = 64;

/** The type that a `POST /api/history` must send, which no form of another site can. */
export const JSON_CONTENT_TYPE = 'application/json';

/** The type of the CSV export. */
export const CSV_CONTENT_TYPE = 'text/csv; charset=utf-8';

/** The name of the file of the export (0018, `Account` mockup). */
export const CSV_FILE_NAME = 'historique-calculatrice.csv';

/** The header that has the browser save the export rather than show it. */
export const CSV_CONTENT_DISPOSITION = `attachment; filename="${CSV_FILE_NAME}"`;

/**
 * The separator of the fields of the export: the semicolon, which a spreadsheet set in French
 * reads, since the comma is its decimal separator.
 */
export const CSV_SEPARATOR = ';';

/** The end of a line of the export, as RFC 4180 writes it. */
export const CSV_LINE_END = '\r\n';

/**
 * The byte order mark that starts the export, so that a spreadsheet reads it as UTF-8 and shows
 * the accents.
 */
export const CSV_BYTE_ORDER_MARK = String.fromCharCode(0xfeff);

/** The first line of the export: the names of its columns. */
export const CSV_HEADERS: readonly string[] = Object.freeze([
  'Date',
  'Calcul',
  'Résultat',
  'Note',
  'Épinglé'
]);

/** The value of the column « Épinglé » for a pinned entry. */
export const CSV_PINNED_VALUE = 'oui';

/** The value of the column « Épinglé » for an entry that is not pinned. */
export const CSV_UNPINNED_VALUE = 'non';

/** A field that a spreadsheet would read badly unless it is quoted. */
export const CSV_QUOTED_FIELD_PATTERN = /[";\r\n]/;

/** A quote of a field, which a quoted field doubles. */
export const CSV_QUOTE = '"';

/**
 * The start of a note that a spreadsheet would run as a formula: the export puts an apostrophe
 * before it, so that the note shows as typed (OWASP, CSV injection).
 */
export const CSV_FORMULA_START_PATTERN = /^[=+\-@\t\r]/;

/** What the export puts before a note that would run as a formula. */
export const CSV_FORMULA_GUARD = "'";

/** The time zone of the dates of the export when the browser gives none, or one that is unknown. */
export const DEFAULT_TIME_ZONE = 'UTC';

/**
 * The locale whose parts of a date the export reads: numbers only, so that the locale changes
 * nothing but the order, which the export sets itself.
 */
export const DATE_PARTS_LOCALE = 'en-US';

/** How the export reads the parts of a date: numbers, hours from 00 to 23. */
export const DATE_PARTS_OPTIONS: Readonly<Intl.DateTimeFormatOptions> = Object.freeze({
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});
