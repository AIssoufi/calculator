/** Unit of a CSS time in seconds, which the minifier of the build prefers when it is shorter. */
const SECONDS_UNIT = 's';

/** Unit of a CSS time in milliseconds. */
const MILLISECONDS_UNIT = 'ms';

/** Milliseconds in a second. */
const MILLISECONDS_PER_SECOND = 1000;

/** Steps of a millisecond kept in a time: `1.1s` gives 1100 rather than 1100.0000000000002. */
const TIME_PRECISION = 1000;

/**
 * Reads a number from the value of a token, with or without its unit: `520ms` gives 520, `60px`
 * gives 60. A missing or unreadable value gives 0, which makes the effect that uses it draw
 * nothing rather than fail.
 *
 * @param value - Value of the CSS variable.
 * @returns The number it starts with, or 0.
 */
export const parseTokenNumber = (value: unknown): number => {
  const number = Number.parseFloat(String(value));

  return Number.isFinite(number) ? number : 0;
};

/**
 * Reads a CSS time from the value of a token, in milliseconds: `520ms` gives 520, and `.52s`, as
 * the minifier of the build writes it, also gives 520. A number without a unit counts as
 * milliseconds; a missing or unreadable value gives 0.
 *
 * @param value - Value of the CSS variable.
 * @returns The time in milliseconds, or 0.
 */
export const parseTokenTime = (value: unknown): number => {
  const text = String(value).trim().toLowerCase();
  const isInSeconds = text.endsWith(SECONDS_UNIT) && !text.endsWith(MILLISECONDS_UNIT);
  const number = parseTokenNumber(text);

  const milliseconds = isInSeconds ? number * MILLISECONDS_PER_SECOND : number;

  return Math.round(milliseconds * TIME_PRECISION) / TIME_PRECISION;
};
