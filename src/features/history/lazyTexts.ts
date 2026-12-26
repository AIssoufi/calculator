import type { TextsByLanguage } from '../language/language';

/** Texts of the headings of the groups of the list of the history. */
export interface HistoryGroupTexts {
  /** Heading of the group of the pinned entries, first in the list. */
  pinned: string;
  /** Heading of the entries of the current day, in the time zone of the browser. */
  today: string;
  /** Heading of the entries of the day before. */
  yesterday: string;
  /**
   * Writes the day and the month of a date, with the year when one is given: `month` is the
   * index from 0, January, and `year` is given only for a day of another year.
   */
  formatDay: (params: { day: number; month: number; year?: number }) => string;
}

/** French abbreviations of the months, from January, as in « 3 déc. ». */
const FRENCH_MONTH_ABBREVIATIONS: readonly string[] = Object.freeze([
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

/** English abbreviations of the months, from January, as in `Dec 3`. */
const ENGLISH_MONTH_ABBREVIATIONS: readonly string[] = Object.freeze([
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
]);

/** Texts of the headings, « Épinglés », « Aujourd'hui », « Hier » or a date, as « 3 déc. ». */
export const HISTORY_GROUP_TEXTS: TextsByLanguage<HistoryGroupTexts> = Object.freeze({
  fr: {
    pinned: 'Épinglés',
    today: "Aujourd'hui",
    yesterday: 'Hier',
    formatDay: ({ day, month, year }) => {
      const dayAndMonth = `${day} ${FRENCH_MONTH_ABBREVIATIONS[month]}`;
      return year === undefined ? dayAndMonth : `${dayAndMonth} ${year}`;
    }
  },
  en: {
    pinned: 'Pinned',
    today: 'Today',
    yesterday: 'Yesterday',
    formatDay: ({ day, month, year }) => {
      const monthAndDay = `${ENGLISH_MONTH_ABBREVIATIONS[month]} ${day}`;
      return year === undefined ? monthAndDay : `${monthAndDay}, ${year}`;
    }
  }
});
