import { EQUALS_KEY_SELECTOR, EMPTY_EXPRESSION, ZERO_ENTRY } from '../calculator/constants';
import { formatTerms, isExpressionComplete } from '../calculator/expression';
import { explainOperationOrder, type OperationOrder } from '../calculator/operationOrder';
import type { Expression, ExpressionTerm } from '../calculator/types';
import { chooseTexts } from '../language/language';
import {
  EXAMPLE_ORDER,
  EXAMPLE_TERMS,
  EXPLANATION_BUTTON_CLASS,
  MAX_VISITOR_STEPS
} from './constants';
import { EXPLANATION_TEXTS } from './texts';

/**
 * When the button of the screen shows: `rest`, before a calculation, to tell the rule; `result`,
 * after a `=` whose result the priority of the operations would change, to tell why.
 */
export type ExplanationMoment = 'rest' | 'result';

/** Parameters of {@link getExplanationMoment}. */
interface GetExplanationMomentParams {
  /** Text of the screen, as the engine writes it. @default '' */
  displayValue?: string;
  /** Expression above the result. @default an empty expression */
  expression?: Expression;
}

/**
 * Tells what the button of the screen says now.
 *
 * @returns The moment, or `null` when the button hides: while a calculation is typed, and after any
 * other `=`.
 * @example getExplanationMoment({ displayValue: '0' }) // 'rest'
 */
export const getExplanationMoment = ({
  displayValue = '',
  expression = EMPTY_EXPRESSION
}: GetExplanationMomentParams = {}): ExplanationMoment | null => {
  const isAtRest = displayValue === ZERO_ENTRY && expression.terms.length === 0;

  if (isAtRest) {
    return 'rest';
  }

  const isSurprising =
    isExpressionComplete(expression) && explainOperationOrder(expression.terms) !== null;

  return isSurprising ? 'result' : null;
};

/** What the explanation shows, in the order it shows it. */
export interface ExplanationDetails extends Pick<OperationOrder, 'steps' | 'scientificResult'> {
  /** Its title, such as « Pourquoi 20 ? ». */
  title: string;
  /** The caption of the steps, such as « Votre calcul : 2 + 3 × 4 ». */
  caption: string;
}

/**
 * Gives the texts of the explanation of a calculation: its own steps up to
 * {@link MAX_VISITOR_STEPS} operations and without `%`, those of the example otherwise.
 *
 * @param terms - Terms of the calculation; none when the explanation opened at rest.
 * @returns The texts, those of the example under the title of the rule for a calculation that has
 * nothing to explain.
 */
export const getExplanationTexts = (terms: readonly ExpressionTerm[] = []): ExplanationDetails => {
  const { restTitle, formatTitle, formatVisitorCaption, formatExampleCaption } =
    chooseTexts(EXPLANATION_TEXTS);
  const order = explainOperationOrder(terms);
  const isShort = order !== null && order.steps.length <= MAX_VISITOR_STEPS;
  const hasPercent = terms.some(term => term.type === 'percent');
  const showsVisitorSteps = isShort && !hasPercent;
  const title = order === null ? restTitle : formatTitle(order.result);
  const { steps, scientificResult } = showsVisitorSteps ? order : EXAMPLE_ORDER;
  const formatCaption = showsVisitorSteps ? formatVisitorCaption : formatExampleCaption;
  const shownTerms = showsVisitorSteps
    ? terms.filter(term => term.type !== 'equals')
    : EXAMPLE_TERMS;

  return {
    title,
    caption: formatCaption(formatTerms(shownTerms)),
    steps,
    scientificResult
  };
};

/**
 * Gives the focus back once the explanation closes: to the button that opened it, or to the key `=`
 * once the button left the screen.
 */
export const returnFocusToCalculator = (): void => {
  const target =
    document.querySelector<HTMLElement>(`.${EXPLANATION_BUTTON_CLASS}`) ??
    document.querySelector<HTMLElement>(EQUALS_KEY_SELECTOR);

  target?.focus();
};
