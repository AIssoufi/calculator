import type { OPERATORS } from './constants';

/** One of the four {@link OPERATORS}, by its symbol: `'+'`, `'-'`, `'*'` or `'/'`. */
export type Operator = (typeof OPERATORS)[keyof typeof OPERATORS];

/** A single digit key, from `'0'` to `'9'`. */
export type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';

/** An operator with its right operand, which a repeated `=` applies again to the result. */
export interface RepeatableOperation {
  /** Operator of the last operation `=` completed. */
  operator: Operator;
  /** Right operand of that operation. */
  operand: number;
  /** Whether that operand is rounded, as {@link ComputedNumber.isRounded} says. */
  isOperandRounded: boolean;
}

/**
 * A number the engine computed, with what it knows of its exactness, which tells the screen whether
 * it may show the number as an exact integer.
 */
export interface ComputedNumber {
  /** Value the engine computes with. */
  value: number;
  /**
   * Whether the value may differ from the exact decimal result of the numbers typed: a fraction
   * lost by the float, as in `9539234.09 × 562942408`, or a result that cannot be written in
   * decimal, as in `1 ÷ 3`, or one computed from such a number. The screen never shows it as an
   * exact integer.
   */
  isRounded: boolean;
}

/**
 * A decimal number written exactly, as `coefficient × 10^exponent`: `1234567.1` is `12345671` times
 * `10^-1`. A coefficient never ends with a zero, so that each number has a single writing.
 */
export interface Decimal {
  /** Significant digits, with the sign, as an integer: `0n` for zero. */
  coefficient: bigint;
  /** Power of ten the coefficient is multiplied by: `0` for zero. */
  exponent: number;
}

/**
 * State of a pocket calculator that evaluates from left to right: `2 + 3 × 4 =` gives `20`.
 * The engine is framework-free: each key press is a pure function from a state to the next one.
 */
export interface CalculatorState {
  /** Running total, the left operand of the next operator; `null` until an operator is pressed. */
  accumulator: number | null;
  /**
   * Whether the running total is rounded, as {@link ComputedNumber.isRounded} says; `false` while
   * there is none.
   */
  isAccumulatorRounded: boolean;
  /** Operator waiting for its right operand, or `null`. */
  pendingOperator: Operator | null;
  /**
   * Number being typed, kept as text so `0.` and `1.0` show as typed; `''` when nothing has been
   * typed since the last operator.
   */
  entry: string;
  /**
   * Unrounded value of a computed entry, after `=` or `%`, which the next operation reads instead of
   * the rounded text of the entry; `null` for a typed or empty entry.
   */
  result: number | null;
  /**
   * Whether the result is rounded, as {@link ComputedNumber.isRounded} says; `false` while there is
   * none.
   */
  isResultRounded: boolean;
  /**
   * Whether the entry holds a computed value, after `=` or `%`: the next digit or decimal point
   * replaces it instead of extending it.
   */
  justEvaluated: boolean;
  /**
   * Last operation `=` completed, which a repeated `=` applies again: `2 + 3 = =` gives `8`;
   * `null` once anything but `=`, `%` or `±` is pressed.
   */
  lastOperation: RepeatableOperation | null;
  /**
   * Whether the last operation gave no finite result; only a digit, a decimal point, `C` or `AC`
   * leave this state.
   */
  hasError: boolean;
}

/**
 * A number of the expression: the text the screen shows and, for a number taken from a result
 * that the screen rounds, the value the engine computed with (Q59 of
 * `docs/design/refonte-neon/REPONSES.md`).
 */
export interface ExpressionNumber {
  /** Number as the engine writes it on the screen, such as `'1250'` or `'0.333333333333'`. */
  value: string;
  /**
   * Full value of a number taken from a result, as JavaScript writes it with up to 17 significant
   * digits, such as `'0.3333333333333333'`: a shared link carries it, so that the engine that
   * opens it computes the same result. Left out for a typed number, and for a result the screen
   * shows in full.
   */
  fullValue?: string;
  /**
   * `true` for a number the engine knows to be rounded, as {@link ComputedNumber.isRounded} says,
   * such as the `0.333333333333` of `1 ÷ 3 =` or the `100000000` of `1 ÷ 3 = × 300000000 =`: the
   * history and a shared link keep it, so that the engine that reads the number again computes
   * the same result. Left out for an exact number.
   */
  isRounded?: boolean;
}

/** A result of the history that « Réutiliser » puts back on the screen. */
export interface ReusedResult {
  /** Result as the screen shows it, as the engine writes it, such as `'0.333333333333'`. */
  value: string;
  /**
   * Full value of the result when the screen rounds it, as {@link ExpressionNumber.fullValue}
   * writes it; left out otherwise.
   */
  fullValue?: string;
  /**
   * Whether the result is rounded, as {@link ComputedNumber.isRounded} says. Left out for a result
   * kept before #182, without its mark: the engine then reads it from its writing, as it did.
   */
  isRounded?: boolean;
}

/** A term of the expression above the result. */
export type ExpressionTerm =
  /** A number, as the engine writes it, such as `'1250'` or `'-0.5'`. */
  | ({ type: 'number' } & ExpressionNumber)
  /** A number the `%` key was applied to, as the engine wrote it before: `12` shows `12 %`. */
  | ({ type: 'percent' } & ExpressionNumber)
  /** An operator. */
  | { type: 'operator'; operator: Operator }
  /** The `=` that ends a complete expression. */
  | { type: 'equals' };

/**
 * The expression above the result: the terms typed since the calculation began, the entry being
 * typed left out, since the result line shows it. It ends with the pending operator until `=`,
 * then with `=` once the calculation is complete.
 */
export interface Expression {
  /** Terms, in the order they were typed. */
  terms: readonly ExpressionTerm[];
  /**
   * Number the entry came from through `%`, as the engine wrote it, with its full value when it
   * was a rounded result, which the expression shows in place of the entry once an operator or
   * `=` follows: `1250 × 12 %` rather than `1250 × 0.12`; `null` when the entry was typed.
   */
  percentOf: ExpressionNumber | null;
}

/** A point of the viewport, in CSS pixels, such as where a click landed. */
export interface ScreenPoint {
  /** Distance from the left edge. */
  x: number;
  /** Distance from the top edge. */
  y: number;
}

/**
 * Identifier of a key of the keypad in the page (`data-key-id`), which a shared session also sends
 * for a key press: `digit-7`, `operator-+`, `decimal-point`, `equals`, `toggle-sign`, `percent`,
 * or `clear` for the key that reads C or AC.
 */
export type KeyId =
  | `digit-${Digit}`
  | `operator-${Operator}`
  | 'decimal-point'
  | 'equals'
  | 'toggle-sign'
  | 'percent'
  | 'clear';

/** A key press, as the expression follows it. */
export type ExpressionKey =
  /** A digit or the decimal point. */
  | { type: 'digit' }
  | { type: 'operator'; operator: Operator }
  | { type: 'equals' }
  | { type: 'percent' }
  | { type: 'toggleSign' }
  | { type: 'clearEntry' }
  | { type: 'clearAll' };
