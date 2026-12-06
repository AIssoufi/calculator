import { EFFECT_TOKEN_NAMES } from '../constants';
import type { EffectTokens } from '../types';

/** What {@link readEffectTokens} needs. */
interface ReadEffectTokensParams {
  /**
   * Gives the value of a CSS variable, by its name with its leading `--`, as
   * `getComputedStyle(document.documentElement).getPropertyValue` does: `''` when it is not set.
   */
  readProperty: (name: string) => string;
}

/** Prefix of the name of a CSS variable. */
const CUSTOM_PROPERTY_PREFIX = '--';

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

/**
 * Reads the effect tokens once, from the CSS variables of `tokens.css`: one source for the CSS
 * and the script. Lives and durations are read as CSS times, in milliseconds.
 *
 * @example
 * const style = getComputedStyle(document.documentElement);
 * readEffectTokens({ readProperty: name => style.getPropertyValue(name) }).lives.digit; // 520
 */
export const readEffectTokens = ({ readProperty }: ReadEffectTokensParams): EffectTokens => {
  const read = (name: string) => readProperty(`${CUSTOM_PROPERTY_PREFIX}${name}`).trim();
  const readNumbers = <Key extends string>({
    names,
    parse = parseTokenNumber
  }: {
    names: Readonly<Record<Key, string>>;
    parse?: (value: string) => number;
  }) =>
    Object.fromEntries(
      Object.entries<string>(names).map(([key, name]) => [key, parse(read(name))])
    ) as Record<Key, number>;
  const colors = Object.fromEntries(
    Object.entries<string>(EFFECT_TOKEN_NAMES.colors).map(([key, name]) => [key, read(name)])
  ) as EffectTokens['colors'];

  return {
    colors,
    lives: readNumbers({ names: EFFECT_TOKEN_NAMES.lives, parse: parseTokenTime }),
    counts: readNumbers({ names: EFFECT_TOKEN_NAMES.counts }),
    durations: readNumbers({ names: EFFECT_TOKEN_NAMES.durations, parse: parseTokenTime }),
    sizes: readNumbers({ names: EFFECT_TOKEN_NAMES.sizes }),
    maxPixelRatio: parseTokenNumber(read(EFFECT_TOKEN_NAMES.maxPixelRatio))
  };
};
