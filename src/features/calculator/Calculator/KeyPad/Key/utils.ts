import {
  ARMED_KEY_CLASS,
  DEFAULT_KEY_FAMILY,
  KEY_CLASS,
  KEY_FAMILIES,
  PRESSED_KEY_CLASS,
  WIDE_KEY_CLASS
} from './constants';
import type { KeyFamily } from './types';

/** Parameters of {@link getKeyClassName}. */
interface KeyClassNameParams {
  /** Family of the key; an unknown one counts as a digit. @default 'digit' */
  family?: unknown;
  /** Whether the key spans two columns. @default false */
  isWide?: boolean;
  /** Whether its keyboard shortcut holds it down. @default false */
  isPressed?: boolean;
  /** Whether it is an operator waiting for its operand; only an operator shows it. @default false */
  isArmed?: boolean;
}

/** Tells whether a value is one of the families of the keys. */
const isKeyFamily = (value: unknown): value is KeyFamily =>
  KEY_FAMILIES.includes(value as KeyFamily);

/**
 * Gives the classes of a key of the design system: its family, its width, and its states.
 *
 * @returns The classes, separated by spaces.
 * @example getKeyClassName({ family: 'op', isArmed: true }) // 'e-key e-key--op is-armed'
 */
export const getKeyClassName = ({
  family,
  isWide = false,
  isPressed = false,
  isArmed = false
}: KeyClassNameParams = {}): string => {
  const keyFamily = isKeyFamily(family) ? family : DEFAULT_KEY_FAMILY;
  const showsArmed = isArmed && keyFamily === 'op';
  const classes = [KEY_CLASS, `${KEY_CLASS}--${keyFamily}`];

  if (isWide) {
    classes.push(WIDE_KEY_CLASS);
  }

  if (isPressed) {
    classes.push(PRESSED_KEY_CLASS);
  }

  if (showsArmed) {
    classes.push(ARMED_KEY_CLASS);
  }

  return classes.join(' ');
};
