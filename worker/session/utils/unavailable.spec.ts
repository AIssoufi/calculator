import { createUnavailableMessage, getDailyResetAt, isFreeTierError } from './unavailable';

const FREE_TIER_ERROR = new Error('Daily requests of the Durable Objects free tier used up');

describe('isFreeTierError', () => {
  it.each([
    ['an error that names the free tier', FREE_TIER_ERROR],
    ['the free tier in capitals', new Error('Exceeded the FREE TIER limit')],
    ['a text thrown as it is', 'Durable Objects free tier exceeded']
  ])('recognizes %s', (_, error) => {
    expect(isFreeTierError(error)).toBe(true);
  });

  it.each([
    ['another error', new Error('Network connection lost.')],
    ['an error without a message', new Error()],
    ['the words apart', new Error('free of any tier')],
    ['an object that only looks like an error', { message: 'Durable Objects free tier' }],
    ['a number', 429],
    ['an empty text', ''],
    ['null', null],
    ['undefined', undefined]
  ])('does not take %s for the free tier', (_, error) => {
    expect(isFreeTierError(error)).toBe(false);
  });
});

describe('getDailyResetAt', () => {
  it.each([
    ['in the middle of a day', Date.UTC(2026, 11, 8, 14, 30), Date.UTC(2026, 11, 9)],
    [
      'one millisecond before midnight',
      Date.UTC(2026, 11, 8, 23, 59, 59, 999),
      Date.UTC(2026, 11, 9)
    ],
    ['at midnight exactly', Date.UTC(2026, 11, 9), Date.UTC(2026, 11, 10)],
    ['one millisecond after midnight', Date.UTC(2026, 11, 9, 0, 0, 0, 1), Date.UTC(2026, 11, 10)],
    ['on the last day of a year', Date.UTC(2026, 11, 31, 20), Date.UTC(2027, 0, 1)],
    ['on a leap day', Date.UTC(2028, 1, 29, 8), Date.UTC(2028, 2, 1)],
    ['at the start of 1970', 0, Date.UTC(1970, 0, 2)]
  ])('gives the next 00:00 UTC %s', (_, now, expected) => {
    expect(getDailyResetAt(now)).toBe(expected);
  });

  it.each([
    ['NaN', Number.NaN],
    ['an infinite time', Number.POSITIVE_INFINITY],
    ['an infinite time in the past', Number.NEGATIVE_INFINITY]
  ])('gives no time for %s', (_, now) => {
    expect(getDailyResetAt(now)).toBeNull();
  });
});

describe('createUnavailableMessage', () => {
  const NOW = Date.UTC(2026, 11, 8, 21, 15);

  it('tells the browsers to come back at 00:00 UTC past a daily limit of the free plan', () => {
    expect(createUnavailableMessage({ error: FREE_TIER_ERROR, now: NOW })).toEqual({
      type: 'closed',
      reason: 'unavailable',
      retryAt: Date.UTC(2026, 11, 9)
    });
  });

  it.each([
    ['another error', new Error('Durable Object is overloaded.'), NOW],
    ['nothing thrown', undefined, NOW],
    ['a limit of the free plan at a time that is not one', FREE_TIER_ERROR, Number.NaN]
  ])('says no time for %s', (_, error, now) => {
    expect(createUnavailableMessage({ error, now })).toEqual({
      type: 'closed',
      reason: 'unavailable'
    });
  });
});
