import {
  ARMED_KEY_CLASS,
  DEFAULT_KEY_FAMILY,
  KEY_CLASS,
  KEY_FAMILIES,
  OPERATOR_FAMILY,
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
  /** Whether the key does nothing: it then shows neither pressed nor armed. @default false */
  isInactive?: boolean;
}

/** Parameters of {@link getKeyAriaPressed}. */
interface KeyAriaPressedParams {
  /** Family of the key; only an operator is a toggle button. @default undefined */
  family?: unknown;
  /** Whether the operator waits for its operand; only `true` presses it. @default false */
  isArmed?: unknown;
}

/** Tells whether a value is one of the families of the keys. */
const isKeyFamily = (value: unknown): value is KeyFamily =>
  KEY_FAMILIES.includes(value as KeyFamily);

/** Tells whether a family is the one of the operators, the only keys that can be armed. */
const isOperatorFamily = (family: unknown): boolean => family === OPERATOR_FAMILY;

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
  isArmed = false,
  isInactive = false
}: KeyClassNameParams = {}): string => {
  const keyFamily = isKeyFamily(family) ? family : DEFAULT_KEY_FAMILY;
  const showsPressed = isPressed && !isInactive;
  const showsArmed = isArmed && !isInactive && isOperatorFamily(keyFamily);
  const classes = [KEY_CLASS, `${KEY_CLASS}--${keyFamily}`];

  if (isWide) {
    classes.push(WIDE_KEY_CLASS);
  }

  if (showsPressed) {
    classes.push(PRESSED_KEY_CLASS);
  }

  if (showsArmed) {
    classes.push(ARMED_KEY_CLASS);
  }

  return classes.join(' ');
};

/**
 * Gives the `aria-pressed` state of a key. An operator is a toggle button, pressed while it waits
 * for its right operand, so that screen readers tell which operator is pending, as its magenta glow
 * shows it; it is not pressed otherwise, so that it never changes from a plain button to a toggle
 * button. The other keys are plain buttons, with no state.
 *
 * @returns `true` or `false` for an operator, `undefined` for any other key, which leaves the
 * attribute out.
 * @example getKeyAriaPressed({ family: 'op', isArmed: true }) // true
 * @example getKeyAriaPressed({ family: 'digit', isArmed: true }) // undefined
 */
export const getKeyAriaPressed = ({ family, isArmed = false }: KeyAriaPressedParams = {}):
  boolean | undefined => (isOperatorFamily(family) ? isArmed === true : undefined);
