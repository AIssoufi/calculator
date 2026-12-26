import type { ComponentProps, ComponentType } from 'react';

/**
 * Family of a key (`Key` guideline of the design system), which gives its color and its glow:
 * digits and the comma, functions (AC / C, ±, %), operators, and `=`.
 */
export type KeyFamily = 'digit' | 'fn' | 'op' | 'eq';

/** What a key gives to the button that draws it: the attributes and the content of a real button. */
export type KeyButtonProps = ComponentProps<'button'> & {
  /** Identifier of the key in the page. A key without one has none. */
  'data-key-id'?: string;
};

/** What a key is drawn with. */
export interface KeyParts {
  /**
   * A plain button, or a component that renders a `<button>` with every prop it is given, to which
   * it may add its own look.
   */
  Button: 'button' | ComponentType<KeyButtonProps>;
}
