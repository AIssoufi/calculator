import { ENTRY_ROW_SELECTOR } from '../../constants';
import type { HistoryEntry } from '../../types';
import type { HistoryGroup } from '../../utils/days';
import {
  HISTORY_SELECTOR,
  ROW_ACTIONS_SELECTOR,
  ROW_SELECTOR,
  ROW_SUMMARY_CLASS,
  FOCUS_FALLBACK_SELECTOR,
  ONE_GROUP_ID
} from './constants';

/**
 * Finds the element that takes the focus once a row is deleted, so that the focus never falls back
 * to the page: the button of the next row, else of the previous one, else the search field, or the
 * heading of a history without one.
 *
 * @param pressed - Button of the row to delete, such as « Supprimer ».
 * @returns The element to focus, or `null` when the row is not in a history.
 */
export const getFocusAfterRemoval = (pressed: Element | null): HTMLElement | null => {
  const row = pressed?.closest(ROW_SELECTOR);
  const history = row?.closest(HISTORY_SELECTOR);

  if (!row || !history) {
    return null;
  }

  const rows = [...history.querySelectorAll(ROW_SELECTOR)];
  const rowIndex = rows.indexOf(row);
  const neighbour = rows[rowIndex + 1] ?? rows[rowIndex - 1];

  return (
    neighbour?.querySelector<HTMLElement>(`.${ROW_SUMMARY_CLASS}`) ??
    history.querySelector<HTMLElement>(FOCUS_FALLBACK_SELECTOR)
  );
};

/**
 * Tells whether the browser can copy a text: only with the clipboard of a secure context, so that
 * « Copier » shows only where it works (R17).
 *
 * @param clipboard - Clipboard of the browser, as `navigator.clipboard` gives it.
 * @returns Whether the clipboard can write a text.
 */
export const canCopyText = (clipboard: Partial<Clipboard> | null | undefined): boolean =>
  typeof clipboard?.writeText === 'function';

/** Parameters of {@link getHeldRowId}. */
interface GetHeldRowIdParams {
  /** List of the history, where the press starts. */
  list?: Element | null;
  /** Element that holds the focus when the press starts, `document.activeElement`. */
  focused?: Element | null;
}

/**
 * Gives the row to keep open during a press of the pointer in the list: the row that holds the
 * focus, while its actions show, as after a focus of the keyboard. The press moves the focus, which
 * would close that row and move the rows below it up, the target of the press with them (J82).
 *
 * @returns The identifier of the calculation of that row, or `null` for none.
 */
export const getHeldRowId = ({ list = null, focused = null }: GetHeldRowIdParams = {}) => {
  const row = focused?.closest<HTMLElement>(ENTRY_ROW_SELECTOR);
  const actions = row?.querySelector(ROW_ACTIONS_SELECTOR);

  if (!row || !actions || !list?.contains(row)) {
    return null;
  }

  const areActionsShown = getComputedStyle(actions).display !== 'none';

  return areActionsShown ? (row.dataset.entryId ?? null) : null;
};

/**
 * Puts the calculations of a list that does not group them by day in one group without a heading,
 * such as « Historique de la session ».
 *
 * @param entries - Calculations, newest first.
 * @returns One group of them all, or no group for no calculation, so that the list says it is
 * empty.
 * @example
 * listInOneGroup([entry]); // [{ id: 'all', label: '', entries: [entry] }]
 * listInOneGroup([]); // []
 */
export const listInOneGroup = (entries: readonly HistoryEntry[] = []): HistoryGroup[] =>
  entries.length === 0 ? [] : [{ id: ONE_GROUP_ID, label: '', entries: [...entries] }];
