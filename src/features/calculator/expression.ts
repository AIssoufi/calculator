import {
  DISPLAY_EQUALS_SIGN,
  EMPTY_ENTRY,
  EMPTY_EXPRESSION,
  EXPRESSION_TERM_SEPARATOR,
  INITIAL_STATE
} from './constants';
import { getTexts } from '../language/language';
import { isEntryRounded } from './engine';
import { formatDisplayNumber, formatOperator } from './format';
import { toComputedNumber, toExpressionNumber } from './fullValue';
import type {
  CalculatorState,
  Expression,
  ExpressionKey,
  ExpressionNumber,
  ExpressionTerm,
  Operator
} from './types';
import { NUMBER_FORMAT } from './texts';
import { isOperator } from './utils';

/** Parameters of {@link followKey}. */
interface FollowKeyParams {
  /** Expression before the key press. Defaults to the empty expression. */
  expression?: Expression;
  /** Key pressed; an unknown key leaves the expression as it is. */
  key?: ExpressionKey;
  /** State of the engine the key was pressed on. Defaults to the initial state. */
  before?: CalculatorState;
  /**
   * State the engine gave for the key. Defaults to `before`: the engine gives back the state it
   * was given when it ignores a key, and the expression then stays as it is.
   */
  after?: CalculatorState;
}

/** What a rule of {@link KEY_RULES} reads to follow a key the engine applied. */
interface KeyRuleParams {
  /** Expression before the key press. */
  expression: Expression;
  /** Key pressed. */
  key: ExpressionKey;
  /** State of the engine the key was pressed on. */
  before: CalculatorState;
  /** State the engine gave for the key. */
  after: CalculatorState;
}

/** Parameters of {@link getEntryTerm}. */
interface EntryTermParams {
  /** Expression the entry belongs to. */
  expression: Expression;
  /** State of the engine whose entry becomes a term. */
  before: CalculatorState;
}

/** The expression as the screen shows it. */
export interface ExpressionText {
  /** Terms before the pending operator, or the whole expression once it is complete. */
  settled: string;
  /** Pending operator, which the screen shows in magenta until `=`; `''` when there is none. */
  pendingOperator: string;
  /** Whether the expression ends with `=`, which the screen shows in muted ink. */
  isComplete: boolean;
}

const EQUALS_TERM: Readonly<ExpressionTerm> = Object.freeze({ type: 'equals' });

/** Gives the last term of an expression, or `undefined` when it is empty. */
const getLastTerm = (expression: Expression): ExpressionTerm | undefined =>
  expression.terms[expression.terms.length - 1];

/**
 * Tells whether an expression is complete: it ends with `=`, so the next number starts a new
 * calculation.
 *
 * @param expression - Expression to read.
 * @returns `false` for an empty expression or one waiting for an operand.
 */
export const isExpressionComplete = (expression: Expression = EMPTY_EXPRESSION): boolean =>
  getLastTerm(expression)?.type === 'equals';

/** Tells whether an expression ends with an operator waiting for its right operand. */
const endsWithOperator = (expression: Expression): boolean =>
  getLastTerm(expression)?.type === 'operator';

/** Builds the term of an operator. */
const toOperatorTerm = (operator: Operator): ExpressionTerm => ({ type: 'operator', operator });

/**
 * Gives the number of the entry of a state: its text, with the full value of a result the text
 * rounds, as after `1 ÷ 3 =`, and the mark of a rounded number.
 */
const getEntryNumber = (state: CalculatorState): ExpressionNumber =>
  toExpressionNumber({
    text: state.entry,
    value: state.result,
    isRounded: isEntryRounded(state)
  });

/**
 * Gives the term the entry becomes once an operator or `=` follows it: the number `%` was applied
 * to, as in `12 %`, or the entry as the engine wrote it, with the full value of a rounded result.
 */
const getEntryTerm = ({ expression, before }: EntryTermParams): ExpressionTerm =>
  expression.percentOf === null
    ? { type: 'number', ...getEntryNumber(before) }
    : { type: 'percent', ...expression.percentOf };

/** Gives the terms the next one continues: none once the expression is complete. */
const getContinuedTerms = (expression: Expression): readonly ExpressionTerm[] =>
  isExpressionComplete(expression) ? [] : expression.terms;

/** Keeps the terms of an expression, and drops the number the entry came from through `%`. */
const keepTerms = (expression: Expression): Expression => ({
  terms: expression.terms,
  percentOf: null
});

/**
 * A digit or the decimal point: after `=` or an error, a new calculation starts with an empty
 * expression; otherwise the entry is typed anew, so the number `%` was applied to is dropped.
 */
const followDigit = ({ expression, before }: KeyRuleParams): Expression => {
  const startsNewCalculation = before.hasError || isExpressionComplete(expression);
  return startsNewCalculation ? EMPTY_EXPRESSION : keepTerms(expression);
};

/**
 * An operator: the entry becomes a term, followed by the operator, which stays pending until `=`;
 * after `=`, the result starts the new expression. With no entry, the operator replaces the
 * pending one, or follows the running total, `0` at first. A total that is not finite ends the
 * expression with `=`, as the error shows.
 */
const followOperator = ({ expression, key, before, after }: KeyRuleParams): Expression => {
  const operator = key.type === 'operator' ? key.operator : null;

  if (!isOperator(operator)) {
    return expression;
  }

  if (before.entry === EMPTY_ENTRY) {
    const terms = endsWithOperator(expression)
      ? expression.terms.slice(0, -1)
      : [
          {
            type: 'number' as const,
            ...toComputedNumber({
              value: before.accumulator ?? 0,
              isRounded: before.isAccumulatorRounded
            })
          }
        ];

    return { terms: [...terms, toOperatorTerm(operator)], percentOf: null };
  }

  const lastTerm = after.hasError ? EQUALS_TERM : toOperatorTerm(operator);
  const terms = [...getContinuedTerms(expression), getEntryTerm({ expression, before }), lastTerm];

  return { terms, percentOf: null };
};

/**
 * `=`: completes the pending operation, as in `48 × 3 + 12 =`. Repeated right after, it shows the
 * operation it repeats on the result, as in `8 + 3 =`. With no operand after the operator, as in
 * `2 + =`, it ends the expression as it is; with no operator at all, it leaves the expression.
 */
const followEquals = ({ expression, before }: KeyRuleParams): Expression => {
  const { entry, pendingOperator, justEvaluated, lastOperation } = before;
  const hasEntry = entry !== EMPTY_ENTRY;
  const isOperationComplete = hasEntry && pendingOperator !== null;

  if (isOperationComplete) {
    return {
      terms: [...expression.terms, getEntryTerm({ expression, before }), EQUALS_TERM],
      percentOf: null
    };
  }

  const repeatsLastOperation = justEvaluated && lastOperation !== null;

  if (repeatsLastOperation) {
    const terms: ExpressionTerm[] = [
      { type: 'number', ...getEntryNumber(before) },
      toOperatorTerm(lastOperation.operator),
      {
        type: 'number',
        ...toComputedNumber({
          value: lastOperation.operand,
          isRounded: lastOperation.isOperandRounded
        })
      },
      EQUALS_TERM
    ];

    return { terms, percentOf: null };
  }

  const isOperandMissing = !hasEntry && pendingOperator !== null;

  return isOperandMissing
    ? { terms: [...expression.terms, EQUALS_TERM], percentOf: null }
    : expression;
};

/**
 * `%`: keeps the entry it was applied to, so the expression shows `12 %` once an operator or `=`
 * follows. After `=`, the result it was applied to no longer matches the expression, which empties.
 * A share that is not finite ends the expression with `12 % =`, as the error shows.
 */
const followPercent = ({ expression, before, after }: KeyRuleParams): Expression => {
  const terms = getContinuedTerms(expression);
  const percentOf = getEntryNumber(before);

  if (after.hasError) {
    return { terms: [...terms, { type: 'percent', ...percentOf }, EQUALS_TERM], percentOf: null };
  }

  return { terms, percentOf };
};

/**
 * `±`: after `=`, the result no longer matches the expression, which empties; otherwise only the
 * entry changes, so the number `%` was applied to is dropped.
 */
const followToggleSign = ({ expression }: KeyRuleParams): Expression =>
  isExpressionComplete(expression) ? EMPTY_EXPRESSION : keepTerms(expression);

/**
 * `C`: clears only the entry, so the expression keeps its terms; after `=` or an error, the engine
 * starts anew, and so does the expression.
 */
const followClearEntry = ({ expression, before }: KeyRuleParams): Expression => {
  const startsNewCalculation = before.hasError || isExpressionComplete(expression);
  return startsNewCalculation ? EMPTY_EXPRESSION : keepTerms(expression);
};

/** `AC`: everything starts anew. */
const followClearAll = (): Expression => EMPTY_EXPRESSION;

/** Rule of each key, which gives the next expression once the engine applied the key. */
const KEY_RULES: Record<ExpressionKey['type'], (params: KeyRuleParams) => Expression> = {
  digit: followDigit,
  operator: followOperator,
  equals: followEquals,
  percent: followPercent,
  toggleSign: followToggleSign,
  clearEntry: followClearEntry,
  clearAll: followClearAll
};

/**
 * Follows a key press with the expression above the result. The engine computes from left to
 * right and keeps only the running total, so the expression keeps what was typed: `48 × 3 + 12`.
 * It is pure, like the engine, and lives next to it, never in it.
 *
 * @returns The next expression; the same one for an unknown key, or a key the engine ignored.
 * @example
 * // After 1 2 5 0 × 1 2 %, `=` gives the terms of `1 250 × 12 % =`.
 */
export const followKey = ({
  expression = EMPTY_EXPRESSION,
  key,
  before = INITIAL_STATE,
  after = before
}: FollowKeyParams = {}): Expression => {
  const isIgnoredByEngine = after === before;

  if (key === undefined || isIgnoredByEngine) {
    return expression;
  }

  // A key of another type can still reach this function at run time.
  const rule: ((params: KeyRuleParams) => Expression) | undefined = KEY_RULES[key.type];

  return rule === undefined ? expression : rule({ expression, key, before, after });
};

/** Writes one term as the screen shows it. */
const formatTerm = (term: ExpressionTerm): string => {
  switch (term.type) {
    case 'number':
      return formatDisplayNumber(term.value);
    case 'percent':
      return formatDisplayNumber(term.value) + getTexts(NUMBER_FORMAT).percentSuffix;
    case 'operator':
      return formatOperator(term.operator);
    case 'equals':
      return DISPLAY_EQUALS_SIGN;
    default:
      return '';
  }
};

/**
 * Writes terms in the language of the app, separated by spaces, as in `1 250 × 12 % =`, or
 * `1,250 × 12% =` in English.
 *
 * @param terms - Terms of an expression.
 * @returns The text, `''` for no term.
 */
export const formatTerms = (terms: readonly ExpressionTerm[] = []): string =>
  terms.map(formatTerm).join(EXPRESSION_TERM_SEPARATOR);

/**
 * Gives the expression as the screen shows it: the pending operator apart, since it stays magenta
 * until `=`, and whether the expression is complete, since it then turns muted.
 *
 * @param expression - Expression to show.
 * @returns Its parts, all empty for an empty expression.
 * @example getExpressionText(expressionOf48Times) // { settled: '48', pendingOperator: '×', isComplete: false }
 */
export const getExpressionText = (expression: Expression = EMPTY_EXPRESSION): ExpressionText => {
  const lastTerm = getLastTerm(expression);

  if (lastTerm?.type === 'operator') {
    return {
      settled: formatTerms(expression.terms.slice(0, -1)),
      pendingOperator: formatTerm(lastTerm),
      isComplete: false
    };
  }

  return {
    settled: formatTerms(expression.terms),
    pendingOperator: '',
    isComplete: isExpressionComplete(expression)
  };
};
