import { formatTerms } from '../../src/features/calculator/expression';
import { formatCopiedNumber } from '../../src/features/calculator/format';
import type { HistoryEntry } from '../../src/features/history/types';
import {
  CSV_BYTE_ORDER_MARK,
  CSV_FORMULA_GUARD,
  CSV_FORMULA_START_PATTERN,
  CSV_HEADERS,
  CSV_LINE_END,
  CSV_PINNED_VALUE,
  CSV_QUOTE,
  CSV_QUOTED_FIELD_PATTERN,
  CSV_SEPARATOR,
  CSV_UNPINNED_VALUE,
  DATE_PARTS_LOCALE,
  DATE_PARTS_OPTIONS,
  DEFAULT_TIME_ZONE
} from './constants';

/** Parameters of {@link formatCsvDate}. */
export interface FormatCsvDateParams {
  /** A date, in milliseconds since the epoch. */
  timestamp: number;
  /** A time zone that {@link readTimeZone} checked, such as `Europe/Paris`. */
  timeZone: string;
}

/** Parameters of {@link formatHistoryCsv}. */
export interface FormatHistoryCsvParams {
  /** The entries to export, in their order, deletion marks left out. */
  entries: readonly HistoryEntry[];
  /** A time zone that {@link readTimeZone} checked. */
  timeZone: string;
}

/**
 * Reads the time zone that the browser gives with the export, so that the dates of the file are
 * those its clock shows.
 *
 * @param value - The parameter of the address, or `null` without one.
 * @returns The time zone, or `UTC` without one, or for a zone the runtime does not know.
 * @example
 * readTimeZone('Europe/Paris'); // 'Europe/Paris'
 * readTimeZone('Mars/Olympus'); // 'UTC'
 */
export const readTimeZone = (value: string | null): string => {
  if (!value) {
    return DEFAULT_TIME_ZONE;
  }

  try {
    return new Intl.DateTimeFormat(DATE_PARTS_LOCALE, { timeZone: value }).resolvedOptions()
      .timeZone;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
};

/**
 * Writes a date as the export gives it: the year first, so that a spreadsheet sorts it, then the
 * time, in a time zone.
 *
 * @returns The date, such as `2026-12-09 14:32`; `''` for a date that is not one.
 * @example formatCsvDate({ timestamp: Date.UTC(2026, 11, 9, 13, 32), timeZone: 'Europe/Paris' })
 * // '2026-12-09 14:32'
 */
export const formatCsvDate = ({ timestamp, timeZone }: FormatCsvDateParams): string => {
  if (!Number.isFinite(timestamp)) {
    return '';
  }

  const parts = new Intl.DateTimeFormat(DATE_PARTS_LOCALE, { ...DATE_PARTS_OPTIONS, timeZone })
    .formatToParts(timestamp)
    .reduce<Partial<Record<Intl.DateTimeFormatPartTypes, string>>>(
      (found, part) => ({ ...found, [part.type]: part.value }),
      {}
    );

  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
};

/**
 * Writes a field of the export: quoted, its quotes doubled, when it holds a separator, a quote or
 * a line break.
 *
 * @param value - The text of the field.
 * @returns The field, as RFC 4180 writes it.
 * @example escapeCsvField('Loyer; charges'); // '"Loyer; charges"'
 */
export const escapeCsvField = (value: string): string => {
  if (!CSV_QUOTED_FIELD_PATTERN.test(value)) {
    return value;
  }

  return `${CSV_QUOTE}${value.replaceAll(CSV_QUOTE, CSV_QUOTE + CSV_QUOTE)}${CSV_QUOTE}`;
};

/**
 * Keeps a cell of text, a calculation or a note, from running as a formula in a spreadsheet: one
 * that starts with `=`, `+`, `-`, `@` or a control character gets an apostrophe before it (#300).
 * The minus sign U+2212 of a negative number, which the screen writes, starts no formula.
 *
 * @param text - The text of the cell.
 * @returns The text, guarded when needed.
 * @example guardFormula('=1+1'); // "'=1+1"
 */
export const guardFormula = (text: string): string =>
  CSV_FORMULA_START_PATTERN.test(text) ? `${CSV_FORMULA_GUARD}${text}` : text;

/** Parameters of {@link toCsvLine}. */
interface ToCsvLineParams {
  /** The entry to write. */
  entry: HistoryEntry;
  /** The time zone of its date. */
  timeZone: string;
}

/** Writes the line of an entry: its date, its calculation, its result, its note and its pin. */
const toCsvLine = ({ entry, timeZone }: ToCsvLineParams) =>
  [
    formatCsvDate({ timestamp: entry.createdAt, timeZone }),
    guardFormula(formatTerms(entry.expression)),
    formatCopiedNumber(entry.result),
    guardFormula(entry.note),
    entry.pinned ? CSV_PINNED_VALUE : CSV_UNPINNED_VALUE
  ]
    .map(escapeCsvField)
    .join(CSV_SEPARATOR);

/**
 * Writes the history of an account as the CSV file of « Exporter mon historique (CSV) » (0018):
 * one line per calculation, with its date in the time zone of the browser, the calculation as the
 * screen writes it, the result as « Copier » writes it, so that a spreadsheet reads it as a
 * number (Q45), the note and whether it is pinned. The calculation and the note are guarded
 * against formulas, the result never (#300). The fields are separated by semicolons, for a
 * spreadsheet set in French, and the file starts with the byte order mark of UTF-8.
 *
 * @returns The text of the file, its first line naming the columns.
 */
export const formatHistoryCsv = ({ entries, timeZone }: FormatHistoryCsvParams): string => {
  const header = CSV_HEADERS.map(escapeCsvField).join(CSV_SEPARATOR);
  const lines = entries.map(entry => toCsvLine({ entry, timeZone }));

  return CSV_BYTE_ORDER_MARK + [header, ...lines].map(line => line + CSV_LINE_END).join('');
};
