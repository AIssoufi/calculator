import { NUMBER_FORMAT } from '../../../../calculator/texts';
import { getTexts } from '../../../../language/language';
import type { HistoryAuthor } from '../../../types';

/** Parameters of {@link getRowClassName}. */
interface GetRowClassNameParams {
  /** Whether the row is selected, cyan with its actions shown. @default false */
  isSelected?: boolean;
  /** Whether the row keeps its actions shown during a press of the pointer. @default false */
  isHeld?: boolean;
  /**
   * Whether the server has not received the last change of the row yet, which dims it
   * (`opacity-pending`). @default false
   */
  isPending?: boolean;
}

/**
 * Gives the classes of a row of the history: the row of the design system, cyan while selected,
 * marked while a press of the pointer holds it open, and dimmed while its change waits for the
 * server.
 *
 * @returns The classes of the row.
 */
export const getRowClassName = ({
  isSelected = false,
  isHeld = false,
  isPending = false
}: GetRowClassNameParams = {}) =>
  [
    'e-hist-item history-row',
    isSelected && 'is-selected',
    isHeld && 'is-held',
    isPending && 'is-pending'
  ]
    .filter(Boolean)
    .join(' ');

/**
 * Gives the classes of the button « Épingler » of a row: a ghost icon button, cyan once pinned.
 *
 * @param isPinned - Whether the row is pinned.
 * @returns The classes of the button.
 */
export const getPinButtonClassName = (isPinned = false): string =>
  isPinned
    ? 'e-iconbtn e-iconbtn--ghost history-row__pin is-pinned'
    : 'e-iconbtn e-iconbtn--ghost history-row__pin';

/**
 * Gives the classes of the expression of a row: the expression of the design system, which lines
 * up the initial of its author before it for a calculation of a shared session.
 *
 * @param author - Who pressed `=`, for a calculation of a shared session.
 * @returns The classes of the expression.
 */
export const getExpressionClassName = (author?: HistoryAuthor | null): string =>
  author ? 'e-hist-item__expr history-row__expr--authored' : 'e-hist-item__expr';

/** Parameters of {@link getSessionAuthorName}. */
interface GetSessionAuthorNameParams {
  /** First names of who pressed `=`, by identifier of entry, as the history slice keeps them. */
  names?: Readonly<Record<string, string>> | null;
  /** Identifier of the entry. */
  id?: string;
}

/**
 * Gives the first name of who pressed `=` for an entry recorded from the session that lives, which
 * only the memory of the page keeps (écart #269).
 *
 * @returns The first name, or `null` for an entry made alone, before a reload or in another
 * session; never a value that the record inherits, such as for the identifier `constructor`.
 * @example
 * getSessionAuthorName({ names: { a1: 'Sarah' }, id: 'a1' }); // 'Sarah'
 * getSessionAuthorName({ names: {}, id: 'constructor' }); // null
 */
export const getSessionAuthorName = ({ names, id }: GetSessionAuthorNameParams): string | null => {
  const isKnownEntry = names != null && id !== undefined && Object.hasOwn(names, id);
  const name = isKnownEntry ? names[id] : null;

  return typeof name === 'string' && name !== '' ? name : null;
};

/**
 * Cuts a result, already written for the screen, after each separator of the thousands of the
 * language of the app: each group keeps the separator that ends it, and the groups joined give
 * the result back. A `<wbr>` between two groups lets the browser wrap a long result after a
 * separator, while a screen reader still reads one number.
 *
 * @param result - The result as the screen shows it, such as `1 250 000`, `Erreur` or `''`.
 * @returns The groups of thousands, each one ending with its separator; one group for a result
 * without a separator, and `['']` for an empty result.
 * @example getResultGroups('1,250,000') // ['1,', '250,', '000'] in English
 */
export const getResultGroups = (result: string): string[] => {
  const { thousandsSeparator } = getTexts(NUMBER_FORMAT);
  const groups = result.split(thousandsSeparator);
  const lastIndex = groups.length - 1;

  return groups.map((group, index) => (index < lastIndex ? group + thousandsSeparator : group));
};
