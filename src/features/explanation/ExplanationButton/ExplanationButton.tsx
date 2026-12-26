import { useEffect, type MouseEvent } from 'react';

import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { selectDisplayValue, selectExpression } from '../../calculator/calculatorSlice';
import { EQUALS_KEY_SELECTOR, KEYBOARD_CLICK_DETAIL } from '../../calculator/constants';
import { PANEL_LAYOUT_QUERY } from '../../history/constants';
import { closeExplanation, openExplanation } from '../../history/viewSlice';
import { chooseTexts } from '../../language/language';
import { EXPLANATION_BUTTON_CLASS, INFO_ICON_PATH } from '../constants';
import { EXPLANATION_BUTTON_TEXTS } from '../texts';
import { getExplanationMoment } from '../utils';
import './ExplanationButton.css';

/** Gives the focus to the key `=` when the button that holds it leaves the screen. */
const giveFocusToEqualsOnRemoval = (button: HTMLButtonElement | null) => () => {
  const holdsFocus = button !== null && document.activeElement === button;

  if (holdsFocus) {
    document.querySelector<HTMLElement>(EQUALS_KEY_SELECTOR)?.focus();
  }
};

/**
 * Renders the button in the top left corner of the screen of the solo calculator, which opens the
 * explanation of the order of the operations (#413): « Calcul de gauche à droite » at rest,
 * « Pourquoi ce résultat ? » after a `=` whose result the priority of the operations would change,
 * and nothing the rest of the time. Beside the history panel, a press with a pointer gives the
 * focus back to the page, so that Enter stays `=`. The explanation closes with the button, when the
 * page leaves the solo calculator, and when the window changes between the panel and the sheet. Must
 * be rendered inside a react-redux `<Provider>`, in the corner of `Screen`.
 */
export function ExplanationButton() {
  const showsPanel = useMediaQuery(PANEL_LAYOUT_QUERY);
  const displayValue = useAppSelector(selectDisplayValue);
  const expression = useAppSelector(selectExpression);
  const dispatch = useAppDispatch();
  const moment = getExplanationMoment({ displayValue, expression });

  useEffect(
    () => () => {
      dispatch(closeExplanation());
    },
    [dispatch, showsPanel]
  );

  if (moment === null) {
    return null;
  }

  const open = (event: MouseEvent<HTMLButtonElement>) => {
    const isPointerClick = event.detail !== KEYBOARD_CLICK_DETAIL;
    const leavesFocusToPage = showsPanel && isPointerClick;

    if (leavesFocusToPage) {
      event.currentTarget.blur();
    }

    dispatch(openExplanation({ terms: expression.terms, takesFocus: !leavesFocusToPage }));
  };

  const isAtRest = moment === 'rest';
  const { rest, resultStart, resultDetail, resultEnd } = chooseTexts(EXPLANATION_BUTTON_TEXTS);

  return (
    <button
      type="button"
      className={EXPLANATION_BUTTON_CLASS}
      ref={giveFocusToEqualsOnRemoval}
      aria-label={isAtRest ? undefined : resultStart + resultDetail + resultEnd}
      aria-haspopup={showsPanel ? undefined : 'dialog'}
      onClick={open}
    >
      {isAtRest ? (
        <span className="explanation-button__rule">
          <Icon path={INFO_ICON_PATH} />
          {rest}
        </span>
      ) : (
        <span className="explanation-button__chip">
          <span>
            {resultStart}
            <span className="explanation-button__detail">{resultDetail}</span>
            {resultEnd}
          </span>
        </span>
      )}
    </button>
  );
}
