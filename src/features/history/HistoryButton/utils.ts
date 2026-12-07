import { HISTORY_BUTTON_CLASS } from '../constants';

/**
 * Gives the classes of the button « Historique »: the icon button of the design system, lit with
 * `glow-cyan` while the history shows.
 *
 * @param isOpen - Whether the panel or the sheet shows.
 * @returns The classes of the button.
 */
export const getHistoryButtonClassName = (isOpen = false): string =>
  isOpen ? `e-iconbtn ${HISTORY_BUTTON_CLASS} is-active` : `e-iconbtn ${HISTORY_BUTTON_CLASS}`;
