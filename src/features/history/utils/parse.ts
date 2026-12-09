import { ENGINE_NUMBER_PATTERN } from '../../calculator/constants';
import { markAsRead, readFullValue } from '../../calculator/fullValue';
import type { ExpressionNumber } from '../../calculator/types';
import { isOperator } from '../../calculator/utils';
import type { HistoryEntry, HistoryTerm, RecordedCalculation } from '../types';
import { toHistoryAuthor } from './author';
import { cleanNote, createDeletionMark } from './entries';

// The readers of a calculation and of an entry of the history, as JSON gives them: from the local
// storage, from a shared session, or from the server of the accounts, which checks each change a
// browser sends with them (decision 0018). They use no API of the browser, so the Worker reads
// them too.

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

/**
 * Tells whether a value is an object whose fields can be read.
 *
 * @param value - Any value, from parsed JSON.
 * @returns Whether it is an object, neither `null` nor an array.
 */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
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
