/**
 * Gives the classes of a row of the history: the row of the design system, cyan while selected.
 *
 * @param isSelected - Whether the row is selected, which shows its actions.
 * @returns The classes of the row.
 */
export const getRowClassName = (isSelected = false): string =>
  isSelected ? 'e-hist-item history-row is-selected' : 'e-hist-item history-row';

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
