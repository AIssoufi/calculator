import { ENGLISH_TRANSLATIONS } from '../../../app/english';
import { setLanguage } from '../../language/language';
import { PINNED_GROUP_ID } from '../lazyConstants';
import { HISTORY_GROUP_TEXTS } from '../lazyTexts';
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
    expect(getDayLabel({ timestamp: NOW, now: NOW })).toBe("Aujourd'hui");
    expect(getDayLabel({ timestamp: MIDNIGHT, now: NOW })).toBe("Aujourd'hui");
  });

  it('names the day before « Hier », up to its last millisecond', () => {
    expect(getDayLabel({ timestamp: LAST_INSTANT_OF_YESTERDAY, now: NOW })).toBe('Hier');
    expect(getDayLabel({ timestamp: at(new Date(2026, 11, 6)), now: MIDNIGHT })).toBe('Hier');
  });

  it.each([
    ['in spring', new Date(2026, 2, 29, 12), new Date(2026, 2, 30, 0, 30)],
    ['in autumn', new Date(2026, 9, 25, 12), new Date(2026, 9, 26, 23, 30)]
  ])('counts « Hier » by calendar day across a change of clock %s', (_season, entry, now) => {
    expect(getDayLabel({ timestamp: at(entry), now: at(now) })).toBe('Hier');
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
    ).toBe('Hier');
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

  it('names the days in English: Today, Yesterday, then the month and the day', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    expect(getDayLabel({ timestamp: NOW, now: NOW })).toBe('Today');
    expect(getDayLabel({ timestamp: MIDNIGHT, now: NOW })).toBe('Today');
    expect(getDayLabel({ timestamp: LAST_INSTANT_OF_YESTERDAY, now: NOW })).toBe('Yesterday');
    expect(getDayLabel({ timestamp: at(new Date(2026, 11, 3, 9)), now: NOW })).toBe('Dec 3');
    expect(
      getDayLabel({ timestamp: at(new Date(2025, 11, 30)), now: at(new Date(2026, 0, 1, 10)) })
    ).toBe('Dec 30, 2025');
  });

  it.each([
    ['Jan 3', 0],
    ['Feb 3', 1],
    ['Mar 3', 2],
    ['Apr 3', 3],
    ['May 3', 4],
    ['Jun 3', 5],
    ['Jul 3', 6],
    ['Aug 3', 7],
    ['Sep 3', 8],
    ['Oct 3', 9],
    ['Nov 3', 10],
    ['Dec 3', 11]
  ])('names %s in English', (label, month) => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    expect(getDayLabel({ timestamp: at(new Date(2026, month, 3)), now: NOW })).toBe(label);
  });

  it('writes in the texts given, whatever the language of the page', () => {
    const texts = HISTORY_GROUP_TEXTS.en;

    expect(getDayLabel({ timestamp: NOW, now: NOW, texts })).toBe('Today');
    expect(
      groupEntries({ entries: [createTestEntry({ createdAt: NOW })], now: NOW, texts }).map(
        ({ label }) => label
      )
    ).toEqual(['Today']);
  });

  it('gives an empty heading in English for a date that is not finite', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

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

  it('keeps the same time, 14:08, in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    expect(formatTime(NOW)).toBe('14:08');
  });
});

describe('groupEntries', () => {
  it('groups the entries by day, in the order of their newest entry', () => {
    const today = createTestEntry({ createdAt: NOW });
    const earlyToday = createTestEntry({ createdAt: MIDNIGHT });
    const yesterday = createTestEntry({ createdAt: LAST_INSTANT_OF_YESTERDAY });
    const older = createTestEntry({ createdAt: at(new Date(2026, 11, 3, 9)) });

    expect(groupEntries({ entries: [today, earlyToday, yesterday, older], now: NOW })).toEqual([
      { id: '2026-12-07', label: "Aujourd'hui", entries: [today, earlyToday] },
      { id: '2026-12-06', label: 'Hier', entries: [yesterday] },
      { id: '2026-12-03', label: '3 déc.', entries: [older] }
    ]);
  });

  it('puts the pinned entries first, in their own group only', () => {
    const today = createTestEntry({ createdAt: NOW });
    const pinned = createTestEntry({ createdAt: at(new Date(2026, 11, 3)), pinned: true });

    expect(groupEntries({ entries: [today, pinned], now: NOW })).toEqual([
      { id: PINNED_GROUP_ID, label: 'Épinglés', entries: [pinned] },
      { id: '2026-12-07', label: "Aujourd'hui", entries: [today] }
    ]);
  });

  it('gives only the pinned group when every entry is pinned', () => {
    const pinned = createTestEntry({ pinned: true });

    expect(groupEntries({ entries: [pinned], now: NOW })).toEqual([
      { id: PINNED_GROUP_ID, label: 'Épinglés', entries: [pinned] }
    ]);
  });

  it('gives no group for an empty history', () => {
    expect(groupEntries({ entries: [], now: NOW })).toEqual([]);
  });

  it('heads the pinned group with Pinned in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    const pinned = createTestEntry({ pinned: true });

    expect(groupEntries({ entries: [pinned], now: NOW })).toEqual([
      { id: PINNED_GROUP_ID, label: 'Pinned', entries: [pinned] }
    ]);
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
