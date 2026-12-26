import {
  PINNED_GROUP_ID,
  PINNED_GROUP_LABEL,
  TODAY_LABEL,
  YESTERDAY_LABEL
} from '../lazyConstants';
import { createTestEntry } from '../testUtils';
import { formatTime, getDayKey, getDayLabel, getTimeToNextDay, groupEntries } from './days';

/** A local time, in milliseconds since the epoch, in the time zone of the machine. */
const at = (date: Date) => date.getTime();

/** 7 December 2026 at 00:00, local time. */
const MIDNIGHT = at(new Date(2026, 11, 7));

/** One millisecond before {@link MIDNIGHT}: the last instant of 6 December. */
const LAST_INSTANT_OF_YESTERDAY = MIDNIGHT - 1;

/** 7 December 2026 at 14:08, local time. */
const NOW = at(new Date(2026, 11, 7, 14, 8));

describe('getDayKey', () => {
  it('gives the local day of a date', () => {
    expect(getDayKey(NOW)).toBe('2026-12-07');
    expect(getDayKey(MIDNIGHT)).toBe('2026-12-07');
    expect(getDayKey(LAST_INSTANT_OF_YESTERDAY)).toBe('2026-12-06');
  });

  it('pads the month, the day and a year before 1000', () => {
    const date = new Date(2026, 0, 5);
    date.setFullYear(987);

    expect(getDayKey(at(new Date(2026, 0, 5)))).toBe('2026-01-05');
    expect(getDayKey(date.getTime())).toBe('0987-01-05');
  });

  it.each([[Number.NaN], [Number.POSITIVE_INFINITY]])('gives an empty key for %s', timestamp => {
    expect(getDayKey(timestamp)).toBe('');
  });
});

describe('getDayLabel', () => {
  it("names the current day « Aujourd'hui », from midnight", () => {
    expect(getDayLabel({ timestamp: NOW, now: NOW })).toBe(TODAY_LABEL);
    expect(getDayLabel({ timestamp: MIDNIGHT, now: NOW })).toBe(TODAY_LABEL);
  });

  it('names the day before « Hier », up to its last millisecond', () => {
    expect(getDayLabel({ timestamp: LAST_INSTANT_OF_YESTERDAY, now: NOW })).toBe(YESTERDAY_LABEL);
    expect(getDayLabel({ timestamp: at(new Date(2026, 11, 6)), now: MIDNIGHT })).toBe(
      YESTERDAY_LABEL
    );
  });

  it.each([
    ['in spring', new Date(2026, 2, 29, 12), new Date(2026, 2, 30, 0, 30)],
    ['in autumn', new Date(2026, 9, 25, 12), new Date(2026, 9, 26, 23, 30)]
  ])('counts « Hier » by calendar day across a change of clock %s', (_season, entry, now) => {
    expect(getDayLabel({ timestamp: at(entry), now: at(now) })).toBe(YESTERDAY_LABEL);
  });

  it('names an older day by its day and month, as « 3 déc. »', () => {
    expect(getDayLabel({ timestamp: at(new Date(2026, 11, 3, 9)), now: NOW })).toBe('3 déc.');
    expect(getDayLabel({ timestamp: at(new Date(2026, 11, 5, 23, 59)), now: NOW })).toBe('5 déc.');
    expect(getDayLabel({ timestamp: at(new Date(2026, 1, 28)), now: NOW })).toBe('28 févr.');
    expect(getDayLabel({ timestamp: at(new Date(2026, 4, 1)), now: NOW })).toBe('1 mai');
  });

  it('adds the year to a day of another year', () => {
    expect(
      getDayLabel({ timestamp: at(new Date(2025, 11, 31)), now: at(new Date(2026, 0, 1, 10)) })
    ).toBe(YESTERDAY_LABEL);
    expect(
      getDayLabel({ timestamp: at(new Date(2025, 11, 30)), now: at(new Date(2026, 0, 1, 10)) })
    ).toBe('30 déc. 2025');
  });

  it('names a day after the current one by its date, as from a clock set back', () => {
    expect(getDayLabel({ timestamp: at(new Date(2026, 11, 8)), now: NOW })).toBe('8 déc.');
  });

  it('gives an empty heading for a date that is not finite', () => {
    expect(getDayLabel({ timestamp: Number.NaN, now: NOW })).toBe('');
  });
});

describe('formatTime', () => {
  it('writes the local hours and minutes with two digits each', () => {
    expect(formatTime(NOW)).toBe('14:08');
    expect(formatTime(at(new Date(2026, 11, 7, 9, 5)))).toBe('09:05');
    expect(formatTime(MIDNIGHT)).toBe('00:00');
    expect(formatTime(LAST_INSTANT_OF_YESTERDAY)).toBe('23:59');
  });

  it('gives an empty text for a date that is not finite', () => {
    expect(formatTime(Number.NaN)).toBe('');
  });
});

describe('groupEntries', () => {
  it('groups the entries by day, in the order of their newest entry', () => {
    const today = createTestEntry({ createdAt: NOW });
    const earlyToday = createTestEntry({ createdAt: MIDNIGHT });
    const yesterday = createTestEntry({ createdAt: LAST_INSTANT_OF_YESTERDAY });
    const older = createTestEntry({ createdAt: at(new Date(2026, 11, 3, 9)) });

    expect(groupEntries({ entries: [today, earlyToday, yesterday, older], now: NOW })).toEqual([
      { id: '2026-12-07', label: TODAY_LABEL, entries: [today, earlyToday] },
      { id: '2026-12-06', label: YESTERDAY_LABEL, entries: [yesterday] },
      { id: '2026-12-03', label: '3 déc.', entries: [older] }
    ]);
  });

  it('puts the pinned entries first, in their own group only', () => {
    const today = createTestEntry({ createdAt: NOW });
    const pinned = createTestEntry({ createdAt: at(new Date(2026, 11, 3)), pinned: true });

    expect(groupEntries({ entries: [today, pinned], now: NOW })).toEqual([
      { id: PINNED_GROUP_ID, label: PINNED_GROUP_LABEL, entries: [pinned] },
      { id: '2026-12-07', label: TODAY_LABEL, entries: [today] }
    ]);
  });

  it('gives only the pinned group when every entry is pinned', () => {
    const pinned = createTestEntry({ pinned: true });

    expect(groupEntries({ entries: [pinned], now: NOW })).toEqual([
      { id: PINNED_GROUP_ID, label: PINNED_GROUP_LABEL, entries: [pinned] }
    ]);
  });

  it('gives no group for an empty history', () => {
    expect(groupEntries({ entries: [], now: NOW })).toEqual([]);
  });
});

describe('getTimeToNextDay', () => {
  it('gives the time until midnight, in the time zone of the browser', () => {
    expect(getTimeToNextDay(new Date(2026, 11, 7, 23, 59).getTime())).toBe(60_000);
    expect(getTimeToNextDay(NOW)).toBe(at(new Date(2026, 11, 8)) - NOW);
  });

  it('gives a whole day at midnight, as the day has just started', () => {
    const midnight = new Date(2026, 11, 7).getTime();

    expect(getTimeToNextDay(midnight)).toBe(new Date(2026, 11, 8).getTime() - midnight);
  });

  it('gives 0 for a time that is not a number, rather than failing', () => {
    expect(getTimeToNextDay(Number.NaN)).toBe(0);
    expect(getTimeToNextDay(Number.POSITIVE_INFINITY)).toBe(0);
  });
});
