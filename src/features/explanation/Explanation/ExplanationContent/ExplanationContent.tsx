import type { MouseEvent, Ref } from 'react';

import { Icon } from '../../../../components/Icon';
import type { ExpressionTerm } from '../../../calculator/types';
import { chooseTexts } from '../../../language/language';
import {
  CLOSE_ICON_PATH,
  EXPLANATION_BODY_CLASS,
  EXPLANATION_TITLE_ID,
  NO_BREAK_SPACE
} from '../../constants';
import { EXPLANATION_TEXTS } from '../../texts';
import { getExplanationTexts } from '../../utils';
import './ExplanationContent.css';

/** The `=` of a step, which stays on the line of its result. */
const STEP_EQUALS = `=${NO_BREAK_SPACE}`;

/** Props of {@link ExplanationContent}. */
interface ExplanationContentProps {
  /**
   * Terms of the calculation it explains, those of the screen when it opened.
   * @default none, for the rule and its example
   */
  terms?: readonly ExpressionTerm[];
  /** The button « Fermer », which takes the focus when the explanation opens. */
  closeRef?: Ref<HTMLButtonElement>;
  /** Called by « Fermer ». */
  onClose?: (event: MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Renders the explanation of the order of the operations, the same in the panel and in the sheet
 * (Order and OrderMobileOpen mockups): its title, which names them through
 * {@link EXPLANATION_TITLE_ID}, « Fermer », the rule, the steps of the calculation as an ordered
 * list, and what a scientific calculator would show.
 */
export function ExplanationContent({ terms = [], closeRef, onClose }: ExplanationContentProps) {
  const { title, caption, steps, scientificResult } = getExplanationTexts(terms);
  const { rule, scientific, close } = chooseTexts(EXPLANATION_TEXTS);

  return (
    <div className="explanation">
      <div className="explanation__header">
        <h2 className="explanation__title" id={EXPLANATION_TITLE_ID}>
          {title}
        </h2>
        <button
          type="button"
          className="e-iconbtn"
          ref={closeRef}
          aria-label={close}
          title={close}
          onClick={onClose}
        >
          <Icon path={CLOSE_ICON_PATH} />
        </button>
      </div>
      <div className={EXPLANATION_BODY_CLASS}>
        <p className="explanation__text">{rule}</p>
        <p className="e-caption explanation__caption">{caption}</p>
        <ol className="explanation__steps">
          {steps.map(({ operation, result }, index) => (
            // Two steps may be the same, and their order never changes: the index names them best.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <li key={index} className="explanation__step">
              <span>
                {operation}{' '}
                <span className="explanation__outcome">
                  {STEP_EQUALS}
                  <strong className="explanation__result">{result}</strong>
                </span>
              </span>
            </li>
          ))}
        </ol>
        <p className="explanation__text">
          {scientific} <strong className="explanation__result">{scientificResult}</strong>.
        </p>
      </div>
    </div>
  );
}
