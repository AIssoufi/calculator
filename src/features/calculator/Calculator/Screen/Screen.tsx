import type { CSSProperties, MouseEvent, ReactNode } from 'react';

import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { LastNote } from '../../../history/LastNote';
import { copyResult } from '../../actions';
import { selectDisplayValue, selectExpression, selectHasError } from '../../calculatorSlice';
import { EQUALS_KEY_SELECTOR, KEYBOARD_CLICK_DETAIL } from '../../constants';
import { getExpressionText } from '../../expression';
import { formatFrenchNumber } from '../../format';
import { COPY_RESULT_LABEL, RESULT_WIDTH_PROPERTY } from './constants';
import { estimateResultWidth, getResultClassName, getScreenClassName } from './utils';
import './Screen.css';

/** Props of {@link Screen}. */
interface ScreenProps {
  /**
   * Whether the result is a polite live region, which screen readers announce at each change. A
   * shared session turns it off and announces its results and errors itself (R16). @default true
   */
  isResultLive?: boolean;
  /**
   * Shown in the top left corner of the screen, such as who pressed the last key of a shared
   * session (Collab mockup). Nothing by default.
   */
  corner?: ReactNode;
}

/**
 * Ref of « Copier le résultat »: when an error takes the button away while it holds the focus, the
 * focus goes to `=` rather than to the page, as after « Réutiliser ». A function of the module, so
 * that React calls it only when the button comes and goes, not on every render.
 *
 * @param button - The button, once rendered.
 * @returns The cleanup that React runs as the button leaves, before it is removed from the page.
 */
const giveFocusToEqualsOnRemoval = (button: HTMLButtonElement | null) => () => {
  const holdsFocus = button !== null && document.activeElement === button;

  if (holdsFocus) {
    document.querySelector<HTMLElement>(EQUALS_KEY_SELECTOR)?.focus();
  }
};

/**
 * Renders the screen of the calculator (`Display` guideline of the design system): the expression
 * above, its pending operator in magenta until `=`, and the result in French below it, which steps
 * its size down rather than being cut. Only the result is a polite live region, so screen readers
 * announce each new result but not the expression. Under the result of a `=`, the chip
 * « Ajouter une note », or the note of the calculation. A button over the result copies it, outside
 * the live region, with a small cyan burst; a click with a pointer then gives the focus back to the
 * page, so that Enter means `=`. During an error, the screen turns red, with nothing to copy. What
 * it is given for its corner shows in the top left, such as who pressed the last key of a shared
 * session. Must be rendered inside a react-redux `<Provider>`.
 */
export function Screen({ isResultLive = true, corner }: ScreenProps) {
  const dispatch = useAppDispatch();
  const displayValue = useAppSelector(selectDisplayValue);
  const expression = useAppSelector(selectExpression);
  const hasError = useAppSelector(selectHasError);
  const { settled, pendingOperator } = getExpressionText(expression);
  const hasPendingOperator = pendingOperator !== '';
  const hasExpression = settled !== '' || hasPendingOperator;
  const result = formatFrenchNumber(displayValue);
  const resultStyle = { [RESULT_WIDTH_PROPERTY]: estimateResultWidth(result) } as CSSProperties;

  const copy = (event: MouseEvent<HTMLButtonElement>) => {
    const isPointerClick = event.detail !== KEYBOARD_CLICK_DETAIL;

    dispatch(copyResult(isPointerClick ? { x: event.clientX, y: event.clientY } : undefined));

    if (isPointerClick) {
      event.currentTarget.blur();
    }
  };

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
        {!hasError && (
          <button
            type="button"
            className="e-screen__copy"
            ref={giveFocusToEqualsOnRemoval}
            aria-label={COPY_RESULT_LABEL}
            title={COPY_RESULT_LABEL}
            onClick={copy}
          />
        )}
      </div>
      <LastNote />
    </div>
  );
}
