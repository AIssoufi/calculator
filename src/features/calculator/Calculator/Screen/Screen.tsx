import type { CSSProperties } from 'react';

import { useAppSelector } from '../../../../app/hooks';
import { LastNote } from '../../../history/LastNote';
import { selectDisplayValue, selectExpression, selectHasError } from '../../calculatorSlice';
import { getExpressionText } from '../../expression';
import { formatFrenchNumber } from '../../format';
import { RESULT_WIDTH_PROPERTY } from './constants';
import { estimateResultWidth, getResultClassName, getScreenClassName } from './utils';
import './Screen.css';

/**
 * Renders the screen of the calculator (`Display` guideline of the design system): the expression
 * above, its pending operator in magenta until `=`, and the result in French below it, which steps
 * its size down rather than being cut. Only the result is a polite live region, so screen readers
 * announce each new result but not the expression. Under the result of a `=`, the chip
 * « Ajouter une note », or the note of the calculation. During an error, the screen turns red.
 * Must be rendered inside a react-redux `<Provider>`.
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
          <bdi>
            {settled}
            {hasPendingOperator && (
              <>
                {' '}
                <span className="op">{pendingOperator}</span>
              </>
            )}
          </bdi>
        )}
      </div>
      <div className={getResultClassName(result)} role="status" style={resultStyle}>
        {result}
      </div>
      <LastNote />
    </div>
  );
}
