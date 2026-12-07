/** Parameters of {@link getRowClassName}. */
interface GetRowClassNameParams {
  /** Whether the row is selected, cyan with its actions shown. @default false */
  isSelected?: boolean;
  /** Whether the row keeps its actions shown during a press of the pointer (J82). @default false */
  isHeld?: boolean;
}

/**
 * Gives the classes of a row of the history: the row of the design system, cyan while selected, and
 * marked while a press of the pointer holds it open.
 *
 * @returns The classes of the row.
 */
export const getRowClassName = ({
  isSelected = false,
  isHeld = false
}: GetRowClassNameParams = {}) =>
  ['e-hist-item history-row', isSelected && 'is-selected', isHeld && 'is-held']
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
