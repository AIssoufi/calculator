import { HISTORY_EXPORT_PATH, HISTORY_TIME_ZONE_PARAM } from '../../../history/constants';

/**
 * Reads the time zone of the browser, in which the export writes the dates.
 *
 * @returns Its name, such as `Europe/Paris`; `''` when the browser gives none.
 */
export const readTimeZone = (): string => {
  try {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();

    return typeof timeZone === 'string' ? timeZone : '';
  } catch {
    return '';
  }
};

/**
 * Gives the address of the export of the history, with the time zone of its dates.
 *
 * @param timeZone - The time zone of the browser; without one, the Worker writes the dates in UTC.
 * @returns The address, relative to the site.
 * @example
 * getExportUrl('Europe/Paris'); // '/api/history/export?tz=Europe%2FParis'
 */
export const getExportUrl = (timeZone: string): string => {
  const zone = typeof timeZone === 'string' ? timeZone.trim() : '';

  if (zone === '') {
    return HISTORY_EXPORT_PATH;
  }

  const query = new URLSearchParams({ [HISTORY_TIME_ZONE_PARAM]: zone });

  return `${HISTORY_EXPORT_PATH}?${query.toString()}`;
};
