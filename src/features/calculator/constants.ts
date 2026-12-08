import type {
  CalculatorState,
  ComputedNumber,
  Decimal,
  Digit,
  Expression,
  KeyId,
  Operator
} from './types';

/** The four arithmetic operators, as the engine and the `pressOperator` action name them. */
export const OPERATORS = Object.freeze({
  ADD: '+',
  SUBTRACT: '-',
  MULTIPLY: '*',
  DIVIDE: '/'
});

/** Symbols of the {@link OPERATORS}, typed loosely so any key can be looked up among them. */
export const OPERATOR_SYMBOLS: readonly unknown[] = Object.values(OPERATORS);

/** Separator of the decimal part of an entry; an entry holds one at most. */
export const DECIMAL_POINT = '.';

/** Prefix of a negative entry. */
export const MINUS_SIGN = '-';

/** Entry of the engine when nothing has been typed since the last operator. */
export const EMPTY_ENTRY = '';

/** Text of a zero entry, and what the screen shows when there is nothing else to show. */
export const ZERO_ENTRY = '0';

/** Most digits an entry can hold, so a typed number stays readable on the screen. */
export const MAX_ENTRY_DIGITS = 9;

/** A key that is one digit from `0` to `9`, and nothing else. */
export const SINGLE_DIGIT_PATTERN = /^[0-9]$/;

/** Every digit of an entry, leaving out its sign and its decimal point. */
export const ANY_DIGIT_PATTERN = /[0-9]/g;

/**
 * Significant digits a result that is not a safe integer is rounded to, which hides float noise
 * such as `0.30000000000000004`.
 */
export const DISPLAY_PRECISION_DIGITS = 12;

/**
 * Smallest magnitude whose integer part holds {@link DISPLAY_PRECISION_DIGITS} digits, which leaves
 * no digit to a fraction: from it, a rounded result is shown in exponent notation.
 */
export const ROUNDED_INTEGER_THRESHOLD = 10 ** (DISPLAY_PRECISION_DIGITS - 1);

/** Digits after the point of a mantissa, so the exponent notation keeps the display precision. */
export const EXPONENT_FRACTION_DIGITS = DISPLAY_PRECISION_DIGITS - 1;

/**
 * Trailing zeros of a mantissa, with its point when nothing is left after it, as in `1.000e+21`.
 */
export const MANTISSA_TRAILING_ZEROS_PATTERN = /\.?0+(?=e)/;

/**
 * Significant digits of the larger operand that a sum or a difference keeps. Below the float
 * precision of about 16 digits, it drops the noise left when close values cancel out, such as
 * `5.55e-17` for `0.1 + 0.2 - 0.3`.
 */
export const ADDITIVE_PRECISION_DIGITS = 15;

/** Divisor of the `%` key: it turns the entry into a fraction of 100. */
export const PERCENT_DIVISOR = 100;

/** {@link PERCENT_DIVISOR}, as an exact number the engine computes with. */
export const PERCENT_DIVISOR_NUMBER: Readonly<ComputedNumber> = Object.freeze({
  value: PERCENT_DIVISOR,
  isRounded: false
});

/** Base of the decimal numbers the engine computes exactly, as a `bigint`. */
export const DECIMAL_BASE = 10n;

/**
 * Prime factors of {@link DECIMAL_BASE}: a fraction whose divisor has no other one is a finite
 * decimal, such as `1 / 8 = 0.125`, while `1 / 3` is not.
 */
export const DECIMAL_BASE_PRIME_FACTORS: readonly bigint[] = Object.freeze([2n, 5n]);

/** Zero, as an exact decimal. */
export const ZERO_DECIMAL: Readonly<Decimal> = Object.freeze({ coefficient: 0n, exponent: 0 });

/** Largest integer a number holds exactly, `2^53 - 1`, as a `bigint`. */
export const MAX_SAFE_INTEGER_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * Start of a positive exponent, as the engine writes it, such as `1.23456789013e+11`. Up to
 * `2^53 - 1`, the engine writes one only for a value it rounded, so a number up to there written
 * with it is rounded too; past it, the engine writes exact values that way as well, such as
 * `1e+21`, and only a mantissa that keeps every digit the screen shows marks a rounded value.
 */
export const POSITIVE_EXPONENT_MARKER = 'e+';

/**
 * Most significant digits that any decimal keeps through a JavaScript number. A full value written
 * with more, such as `0.3333333333333333` or `5370039409100289`, is taken for a rounded one when a
 * shared link or a replay reads it back, since the link does not say.
 */
export const MAX_EXACT_SIGNIFICANT_DIGITS = 15;

/**
 * Pending operators after which `%` takes a share of the running total, so `200 + 10 %` adds `20`;
 * after any other operator, `%` only divides the entry by {@link PERCENT_DIVISOR}.
 */
export const SHARE_OF_TOTAL_OPERATORS: readonly Operator[] = Object.freeze([
  OPERATORS.ADD,
  OPERATORS.SUBTRACT
]);

/** Text the screen shows when an operation gives no finite result, such as a division by zero. */
export const ERROR_MESSAGE = 'Erreur';

/**
 * A number as the engine writes it, in an entry or a result: an optional minus sign, the integer
 * digits, an optional point with the digits typed after it, then an optional exponent, as in
 * `'-1250.75'`, `'0.'` or `'1.52415787502e+16'`.
 */
export const ENGINE_NUMBER_PATTERN =
  /^(?<sign>-?)(?<integer>[0-9]+)(?:\.(?<fraction>[0-9]*))?(?:e(?<exponentSign>[+-])(?<exponent>[0-9]+))?$/;

/** The zeros that start the digits of a number, which are not significant, as in `0.0012`. */
export const LEADING_ZEROS_PATTERN = /^0+/;

/** Each place of an integer part where a thousands separator goes, counted from its last digit. */
export const THOUSANDS_GROUP_PATTERN = /\B(?=(?:[0-9]{3})+$)/g;

/** Separator of the thousands on screen: the narrow no-break space U+202F, as in `1 250`. */
export const THOUSANDS_SEPARATOR = '\u202F';

/** Separator of the decimal part on screen, as French writes `1 250,75`. */
export const DECIMAL_COMMA = ',';

/** Minus sign of a negative number or exponent on screen: U+2212, not the hyphen of the engine. */
export const DISPLAY_MINUS_SIGN = '\u2212';

/** Plus sign of a positive exponent on screen, as in `1,52415787502e+16`. */
export const DISPLAY_PLUS_SIGN = '+';

/** Letter between the mantissa and the exponent on screen, as the engine writes it. */
export const EXPONENT_MARKER = 'e';

/** Symbol the screen shows for each of the {@link OPERATORS}. */
export const DISPLAY_OPERATOR_SYMBOLS: Readonly<Record<Operator, string>> = Object.freeze({
  [OPERATORS.ADD]: '+',
  [OPERATORS.SUBTRACT]: DISPLAY_MINUS_SIGN,
  [OPERATORS.MULTIPLY]: '×',
  [OPERATORS.DIVIDE]: '÷'
});

/** Symbol the screen shows for `=` at the end of a complete expression. */
export const DISPLAY_EQUALS_SIGN = '=';

/** Text after a number the `%` key was applied to, in the expression: `12 %`. */
export const PERCENT_SUFFIX = ' %';

/** Separator of the terms of an expression on screen, as in `48 × 3 + 12`. */
export const EXPRESSION_TERM_SEPARATOR = ' ';

/** Expression before any key press, after `AC`, and when a new calculation starts. */
export const EMPTY_EXPRESSION: Readonly<Expression> = Object.freeze({
  terms: Object.freeze([]),
  percentOf: null
});

/** State of the engine before any key press, and after `AC`. */
export const INITIAL_STATE: Readonly<CalculatorState> = Object.freeze({
  accumulator: null,
  isAccumulatorRounded: false,
  pendingOperator: null,
  entry: EMPTY_ENTRY,
  result: null,
  isResultRounded: false,
  justEvaluated: false,
  lastOperation: null,
  hasError: false
});

/**
 * Identifiers of the keys in the page (`data-key-id`), from which the effects of a press start: a
 * digit is `digit-7`, an operator `operator-+`, with the value of its action.
 */
export const KEY_IDS = Object.freeze({
  digitPrefix: 'digit-',
  operatorPrefix: 'operator-',
  decimalPoint: 'decimal-point',
  equals: 'equals',
  toggleSign: 'toggle-sign',
  percent: 'percent',
  clear: 'clear'
});

/** The ten digits, from `0` to `9`. */
const DIGITS: readonly Digit[] = Object.freeze(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);

/**
 * The identifier of each of the 19 keys of the keypad, which a shared session accepts in a key
 * press: the ten digits, the four operators, then the decimal point, `=`, `±`, `%` and the clear
 * key.
 */
export const ALL_KEY_IDS: readonly KeyId[] = Object.freeze([
  ...DIGITS.map(digit => `${KEY_IDS.digitPrefix}${digit}` as const),
  ...Object.values(OPERATORS).map(operator => `${KEY_IDS.operatorPrefix}${operator}` as const),
  KEY_IDS.decimalPoint,
  KEY_IDS.equals,
  KEY_IDS.toggleSign,
  KEY_IDS.percent,
  KEY_IDS.clear
]);

/** The key `=`, found by its identifier in the page. */
export const EQUALS_KEY_SELECTOR = `[data-key-id="${KEY_IDS.equals}"]`;

/** Class of the screen of the design system, where the effects of the screen start. */
export const SCREEN_CLASS = 'e-screen';

/** Class of the result of the screen, which the bursts leave clear while `=` clears its line. */
export const RESULT_CLASS = 'e-screen__result';

/**
 * Class of the keypad of the design system. In landscape it stands right of the screen, and the
 * sweep of `=` runs down the joint between them.
 */
export const KEYS_CLASS = 'e-keys';

/**
 * `detail` of a click that the keyboard fires on a focused button; a pointer click counts 1 or
 * more. A key or the result clicked with a pointer gives the focus back to the page, so that Enter
 * then means `=`.
 */
export const KEYBOARD_CLICK_DETAIL = 0;
