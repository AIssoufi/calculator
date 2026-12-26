/*
 * The constants of the parts of the history that load on demand: its list, its search and its
 * export. They stay apart from `constants.ts`, which the main script loads: a module shared by the
 * main script and a chunk loads whole with the main script, every one of its constants included.
 */

/** Accents and other combining marks, which the search drops once the text is decomposed. */
export const COMBINING_MARKS_PATTERN = /\p{M}/gu;

/** Every space, the narrow no-break space of the thousands included, which the search drops. */
export const SPACES_PATTERN = /\s/g;

/** Heading of the group of the pinned entries, first in the list. */
export const PINNED_GROUP_LABEL = 'Épinglés';

/** Heading of the entries of the current day, in the time zone of the browser. */
export const TODAY_LABEL = "Aujourd'hui";

/** Heading of the entries of the day before. */
export const YESTERDAY_LABEL = 'Hier';

/** Identifier of the group of the pinned entries, which no day key can take. */
export const PINNED_GROUP_ID = 'pinned';

/** French abbreviations of the months, from January, as in « 3 déc. ». */
export const MONTH_ABBREVIATIONS: readonly string[] = Object.freeze([
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.'
]);

/** Hours of a day: setting them on a date moves it to the midnight that starts the next day. */
export const HOURS_PER_DAY = 24;

/** Digits of the hours and minutes of a time, as in `09:05`. */
export const TIME_PART_LENGTH = 2;

/** Separator of the hours and minutes of a time. */
export const TIME_SEPARATOR = ':';

/** Separator of the parts of a day key, as in `2026-12-07`. */
export const DAY_KEY_SEPARATOR = '-';

/** Digits of the year of a day key. */
export const DAY_KEY_YEAR_LENGTH = 4;

/** The name of the file of the export, which the Worker gives and the page announces (Account). */
export const HISTORY_EXPORT_FILE_NAME = 'historique-calculatrice.csv';
