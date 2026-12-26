import type { CSSProperties, ReactNode } from 'react';

import { EMPTY_EXPRESSION } from '../../../constants';
import { getExpressionText } from '../../../expression';
import { formatDisplayNumber } from '../../../format';
import type { Expression } from '../../../types';
import { RESULT_WIDTH_PROPERTY } from '../constants';
import { estimateResultWidth, getResultClassName, getScreenClassName } from '../utils';
import '../Screen.css';

/** Text of a screen on which nothing was typed. */
const BLANK_DISPLAY = '0';

/** Props of {@link ScreenReadout}. */
interface ScreenReadoutProps {
  /** What the screen shows, as the engine gives it: an entry, a result or an error. @default '0' */
  displayValue?: string;
  /** Expression above the result. Empty by default. */
  expression?: Expression;
  /** Whether the screen shows an error, in red. @default false */
  hasError?: boolean;
  /** Whether the result is a polite live region. @default false */
  isResultLive?: boolean;
  /** Shown in the top left corner of the screen. Nothing by default. */
  corner?: ReactNode;
  /** Shown over the result, such as the button that copies it. Nothing by default. */
  resultTool?: ReactNode;
  /** Shown under the result, such as the note of the calculation. Nothing by default. */
  children?: ReactNode;
}

/**
 * Renders what the screen of the calculator reads (`Display` guideline of the design system): the
 * expression above, its pending operator in magenta until `=`, and the result in the language of the app
 * below it, which steps its size down rather than being cut. It only draws what it is given, without a store:
 * the calculator gives it its state and its tools, the demonstration of a shared session its
 * scripted calculation.
 */
export function ScreenReadout({
  displayValue = BLANK_DISPLAY,
  expression = EMPTY_EXPRESSION,
  hasError = false,
  isResultLive = false,
  corner,
  resultTool,
  children
}: ScreenReadoutProps) {
  const { settled, pendingOperator } = getExpressionText(expression);
  const hasPendingOperator = pendingOperator !== '';
  const hasExpression = settled !== '' || hasPendingOperator;
  const result = formatDisplayNumber(displayValue);
  const resultStyle = { [RESULT_WIDTH_PROPERTY]: estimateResultWidth(result) } as CSSProperties;

  return (
    <div className={getScreenClassName(hasError)}>
      {corner}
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
      <div className="e-screen__result-line">
        <div
          className={getResultClassName(result)}
          role={isResultLive ? 'status' : undefined}
          style={resultStyle}
        >
          {result}
        </div>
        {resultTool}
      </div>
      {children}
    </div>
  );
}
