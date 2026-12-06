import type { KeyFamily } from './types';

/** `detail` of a click that the keyboard fires on a focused button; a pointer click counts 1 or more. */
export const KEYBOARD_CLICK_DETAIL = 0;

/** Families of the keys, each with its class of the design system. */
export const KEY_FAMILIES: readonly KeyFamily[] = Object.freeze(['digit', 'fn', 'op', 'eq']);

/** Family of a key that names none, or a family that does not exist. */
export const DEFAULT_KEY_FAMILY: KeyFamily = 'digit';

/** Class of every key of the design system. */
export const KEY_CLASS = 'e-key';

/** Class of a key twice as wide, the `0`. */
export const WIDE_KEY_CLASS = 'e-key--wide';

/** Class of a key held down with its keyboard shortcut; the pointer shows it with `:active`. */
export const PRESSED_KEY_CLASS = 'is-pressed';

/** Class of an operator key that waits for its right operand. */
export const ARMED_KEY_CLASS = 'is-armed';
