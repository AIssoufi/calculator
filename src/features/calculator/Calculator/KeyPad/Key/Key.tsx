import type { MouseEvent } from 'react';

import { KEYBOARD_CLICK_DETAIL } from '../../../constants';
import { useKeyboardShortcut } from './hooks';
import type { KeyFamily } from './types';
import { getKeyAriaPressed, getKeyClassName } from './utils';
import './Key.css';

/** Props of {@link Key}. */
interface KeyProps {
  /** Text shown on the key. @default '' */
  label?: string;
  /**
   * Name read by screen readers instead of the label, for a label that is a symbol. It starts with
   * the label when the label is a word, such as « AC, tout effacer » (WCAG 2.5.3).
   */
  name?: string;
  /** Family of the key, which gives its color and its glow. @default 'digit' */
  family?: KeyFamily;
  /** Whether the key spans two columns, like the `0`. @default false */
  isWide?: boolean;
  /**
   * Whether an operator key waits for its right operand, which it shows, and tells screen readers
   * with `aria-pressed`. @default false
   */
  isArmed?: boolean;
  /** Values of `KeyboardEvent.key` that press the key from anywhere on the page. @default [] */
  shortcuts?: readonly string[];
  /** Called when the key is pressed. Without it, a press does nothing. */
  onPress?: () => void;
  /**
   * Identifier of the key in the page (`data-key-id`), from which the effects of a press start,
   * whether it comes from a click or from the keyboard. Without it, the effects play without the
   * key.
   */
  keyId?: string;
}

/**
 * Renders a key of the keypad (`Key` guideline of the design system): a real button, pressed by a
 * click, by the keyboard once focused, or by one of its shortcuts, which also shows it pressed. A
 * key clicked with a pointer gives the focus back to the page, so that Enter then means `=` rather
 * than this key again. An operator key is a toggle button, pressed while it is armed.
 */
export function Key({
  label = '',
  name,
  family,
  isWide = false,
  isArmed = false,
  shortcuts,
  onPress,
  keyId
}: KeyProps) {
  const press = () => {
    onPress?.();
  };
  const isPressed = useKeyboardShortcut({ keys: shortcuts, onPress: press });

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const isPointerClick = event.detail !== KEYBOARD_CLICK_DETAIL;

    press();

    if (isPointerClick) {
      event.currentTarget.blur();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={name}
      aria-pressed={getKeyAriaPressed({ family, isArmed })}
      data-key-id={keyId}
      className={getKeyClassName({ family, isWide, isPressed, isArmed })}
    >
      {label}
    </button>
  );
}
