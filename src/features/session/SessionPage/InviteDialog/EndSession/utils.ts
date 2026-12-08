import { NAMES_LOCALE } from '../../constants';
import { ENDED_PAGE_TITLE, HISTORY_KEPT_TEXT } from './constants';

/** Joins first names as French writes a list: « Sarah », « Sarah et Karim ». */
const NAMES_FORMAT = new Intl.ListFormat(NAMES_LOCALE, { style: 'long', type: 'conjunction' });

/**
 * Gives the warning of the host about to end the session: who will see « Cette session est
 * terminée », in words that agree with any first name rather than the « Sarah sera déconnectée »
 * of the Invite mockup (écart #280), then what happens to the calculations.
 *
 * @param guestNames - First names of the guests, in order of arrival.
 * @returns The warning, with the guests in the singular or the plural, or the end alone without
 * guests.
 * @example
 * getEndWarning(['Sarah']);
 * // 'Sarah verra « Cette session est terminée ». Les calculs restent dans votre historique.'
 */
export const getEndWarning = (guestNames: readonly string[]): string => {
  if (guestNames.length === 0) {
    return HISTORY_KEPT_TEXT;
  }

  const verb = guestNames.length === 1 ? 'verra' : 'verront';

  return `${NAMES_FORMAT.format(guestNames)} ${verb} « ${ENDED_PAGE_TITLE} ». ${HISTORY_KEPT_TEXT}`;
};
