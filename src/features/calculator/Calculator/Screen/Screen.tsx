import type { CSSProperties } from 'react';

import { useAppSelector } from '../../../../app/hooks';
import { selectDisplayValue, selectExpression, selectHasError } from '../../calculatorSlice';
import { getExpressionText } from '../../expression';
import { formatFrenchNumber } from '../../format';
import { EXPRESSION_TEXT_CLASS, RESULT_WIDTH_PROPERTY } from './constants';
import { estimateResultWidth, getResultClassName, getScreenClassName } from './utils';
import './Screen.css';

/**
 * Renders the screen of the calculator (`Display` guideline of the design system): the expression
 * above, its pending operator in magenta until `=`, and the result in French below it, which steps
 * its size down rather than being cut. Only the result is a polite live region, so screen readers
 * announce each new result but not the expression. During an error, the screen turns red. Must be
 * rendered inside a react-redux `<Provider>`.
 */
export function Screen() {
  const displayValue = useAppSelector(selectDisplayValue);
  const expression = useAppSelector(selectExpression);
  const hasError = useAppSelector(selectHasError);
  const { settled, pendingOperator } = getExpressionText(expression);
  const hasPendingOperator = pendingOperator !== '';
  const hasExpression = settled !== '' || hasPendingOperator;
  const result = formatFrenchNumber(displayValue);
  const resultStyle = { [RESULT_WIDTH_PROPERTY]: estimateResultWidth(result) } as CSSProperties;

  return (
    <div className={getScreenClassName(hasError)}>
      <div className="e-screen__expr">
        {hasExpression && (
          <span className={EXPRESSION_TEXT_CLASS}>
            {settled}
            {hasPendingOperator && (
              <>
                {' '}
                <span className="op">{pendingOperator}</span>
              </>
            )}
          </span>
        )}
      </div>
      <div className={getResultClassName(result)} role="status" style={resultStyle}>
        {result}
      </div>
    </div>
  );
}
