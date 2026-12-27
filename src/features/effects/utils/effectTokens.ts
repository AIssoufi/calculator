import { EFFECT_TOKEN_NAMES } from '../lazyConstants';
import type { EffectTokens } from '../types';
import { parseTokenNumber, parseTokenTime } from './tokens';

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
