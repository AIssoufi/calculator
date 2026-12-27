import { chooseTexts } from '../../language/language';
import {
  DAY_KEY_SEPARATOR,
  DAY_KEY_YEAR_LENGTH,
  HOURS_PER_DAY,
  PINNED_GROUP_ID,
  TIME_PART_LENGTH,
  TIME_SEPARATOR
} from '../lazyConstants';
import { HISTORY_GROUP_TEXTS, type HistoryGroupTexts } from '../lazyTexts';
import type { HistoryEntry } from '../types';

/** A group of the list of the history, under its heading. */
export interface HistoryGroup {
  /** Identifier of the group: `pinned`, or the day of its entries, as in `2026-12-07`. */
  id: string;
  /** Heading of the group: « Épinglés », « Aujourd'hui », « Hier » or a date, as « 3 déc. ». */
  label: string;
  /** Entries of the group, newest first. */
  entries: HistoryEntry[];
}

/** Parameters of {@link getDayLabel}. */
interface GetDayLabelParams {
  /** Date to name, in milliseconds since the epoch. */
  timestamp: number;
  /** Current time, in milliseconds since the epoch. */
  now: number;
  /** Texts of the headings. @default those of the language of the page */
  texts?: HistoryGroupTexts;
}

/** Parameters of {@link groupEntries}. */
interface GroupEntriesParams {
  /** Entries shown, newest first. */
  entries: readonly HistoryEntry[];
  /** Current time, in milliseconds since the epoch. */
  now: number;
  /** Texts of the headings. @default those of the language of the page */
  texts?: HistoryGroupTexts;
}

/** Parameters of {@link padNumber}. */
interface PadNumberParams {
  /** Number to write. */
  value: number;
  /** Digits to write, leading zeros included. */
  length: number;
}

/** Parameters of {@link shiftDays}. */
interface ShiftDaysParams {
  /** Date to start from, in milliseconds since the epoch. */
  timestamp: number;
  /** Days to move, negative toward the past. */
  days: number;
}

/** Writes a number with leading zeros, as in `09`. */
const padNumber = ({ value, length }: PadNumberParams): string =>
  String(value).padStart(length, '0');

/** Gives the timestamp of the same time of day a number of days away, in the local time zone. */
const shiftDays = ({ timestamp, days }: ShiftDaysParams): number => {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + days);
  return date.getTime();
};

/**
 * Gives the day of a date in the time zone of the browser, which groups the entries.
 *
 * @param timestamp - Date in milliseconds since the epoch.
 * @returns The day, as in `2026-12-07`; `''` for a date that is not a finite number.
 */
export const getDayKey = (timestamp: number): string => {
  if (!Number.isFinite(timestamp)) {
    return '';
  }

  const date = new Date(timestamp);

  return [
    padNumber({ value: date.getFullYear(), length: DAY_KEY_YEAR_LENGTH }),
    padNumber({ value: date.getMonth() + 1, length: TIME_PART_LENGTH }),
    padNumber({ value: date.getDate(), length: TIME_PART_LENGTH })
  ].join(DAY_KEY_SEPARATOR);
};

/**
 * Names the day of a date for the heading of its group, in the time zone of the browser:
 * « Aujourd'hui » or « Hier » in French, `Today` or `Yesterday` in English, then the day and the
 * month, as « 3 déc. » or `Dec 3`, with the year when it is not the current one.
 *
 * @returns The heading; `''` for a date that is not a finite number.
 * @example getDayLabel({ timestamp: Date.parse('2026-12-03T10:00'), now }) // '3 déc.'
 */
export const getDayLabel = ({
  timestamp,
  now,
  texts = chooseTexts(HISTORY_GROUP_TEXTS)
}: GetDayLabelParams): string => {
  const { today, yesterday, formatDay } = texts;
  const dayKey = getDayKey(timestamp);

  if (dayKey === '') {
    return '';
  }

  if (dayKey === getDayKey(now)) {
    return today;
  }

  if (dayKey === getDayKey(shiftDays({ timestamp: now, days: -1 }))) {
    return yesterday;
  }

  const date = new Date(timestamp);
  const isCurrentYear = date.getFullYear() === new Date(now).getFullYear();

  return formatDay({
    day: date.getDate(),
    month: date.getMonth(),
    year: isCurrentYear ? undefined : date.getFullYear()
  });
};

/**
 * Writes the time of a date in the time zone of the browser, as the rows of the history show it.
 *
 * @param timestamp - Date in milliseconds since the epoch.
 * @returns The hours and minutes, as `14:08`; `''` for a date that is not a finite number.
 */
export const formatTime = (timestamp: number): string => {
  if (!Number.isFinite(timestamp)) {
    return '';
  }

  const date = new Date(timestamp);

  return [
    padNumber({ value: date.getHours(), length: TIME_PART_LENGTH }),
    padNumber({ value: date.getMinutes(), length: TIME_PART_LENGTH })
  ].join(TIME_SEPARATOR);
};

/**
 * Groups the entries for the list of the history: the pinned ones first, under « Épinglés » in
 * French and `Pinned` in English, then the others by day, in the time zone of the browser. A
 * pinned entry shows only in its group.
 *
 * @returns The groups, each with at least one entry, in the order of their newest entry.
 * @example groupEntries({ entries, now }) // [{ id: 'pinned', … }, { id: '2026-12-07', label: "Aujourd'hui", … }]
 */
export const groupEntries = ({
  entries,
  now,
  texts = chooseTexts(HISTORY_GROUP_TEXTS)
}: GroupEntriesParams): HistoryGroup[] => {
  const pinned = entries.filter(entry => entry.pinned);
  const groups: HistoryGroup[] =
    pinned.length > 0 ? [{ id: PINNED_GROUP_ID, label: texts.pinned, entries: pinned }] : [];
  const groupsByDay = new Map<string, HistoryGroup>();

  for (const entry of entries) {
    if (entry.pinned) {
      continue;
    }

    const dayKey = getDayKey(entry.createdAt);
    const group = groupsByDay.get(dayKey);

    if (group) {
      group.entries.push(entry);
      continue;
    }

    const newGroup = {
      id: dayKey,
      label: getDayLabel({ timestamp: entry.createdAt, now, texts }),
      entries: [entry]
    };
    groupsByDay.set(dayKey, newGroup);
    groups.push(newGroup);
  }

  return groups;
};

/**
 * Gives the time left until the next day starts, at midnight in the time zone of the browser, a
 * change of clock included.
 *
 * @param timestamp - Current time, in milliseconds since the epoch.
 * @returns The milliseconds until midnight, more than 0; 0 for a time that is not a number.
 * @example getTimeToNextDay(new Date(2026, 11, 7, 23, 59).getTime()) // 60000
 */
export const getTimeToNextDay = (timestamp: number): number => {
  if (!Number.isFinite(timestamp)) {
    return 0;
  }

  const nextDay = new Date(timestamp);
  nextDay.setHours(HOURS_PER_DAY, 0, 0, 0);

  return nextDay.getTime() - timestamp;
};
