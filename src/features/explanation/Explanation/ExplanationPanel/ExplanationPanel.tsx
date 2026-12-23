import { useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react';

import { useAppDispatch } from '../../../../app/hooks';
import { KEYBOARD_CLICK_DETAIL } from '../../../calculator/constants';
import { HISTORY_PANEL_CLASS } from '../../../history/constants';
import { closeExplanation } from '../../../history/viewSlice';
import { EXPLANATION_TITLE_ID } from '../../constants';
import type { OpenedExplanation } from '../../types';
import { returnFocusToCalculator } from '../../utils';
import { ExplanationContent } from '../ExplanationContent';
import './ExplanationPanel.css';

/** Props of {@link ExplanationPanel}. */
interface ExplanationPanelProps {
  /** What it explains. @default the rule and its example, without the focus */
  explanation?: OpenedExplanation;
}

/** The explanation of the rule alone, which leaves the focus where it is. */
const DEFAULT_EXPLANATION: OpenedExplanation = Object.freeze({ terms: [], takesFocus: false });

/**
 * Renders the explanation in place of the panel of the history, on the desktop (Order mockup): a
 * complementary landmark of the same size, named by its title, which blocks nothing: the keys go on
 * computing and Escape stays `C`. Opened with the keyboard, it gives the focus to « Fermer », then
 * back to the button of the screen, or to `=`, once it closes. Closed with a pointer, it leaves the
 * focus to the page, so that Enter stays `=`. Must be rendered inside a react-redux `<Provider>`, in
 * the grid of the page (`App`).
 */
export function ExplanationPanel({ explanation = DEFAULT_EXPLANATION }: ExplanationPanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dispatch = useAppDispatch();

  // The button may open another explanation while this one shows, which takes the focus again.
  useEffect(() => {
    if (explanation.takesFocus) {
      closeRef.current?.focus();
    }
  }, [explanation]);

  // Before the panel leaves the page, which would lose the focus it holds.
  useLayoutEffect(() => {
    const panel = panelRef.current;

    return () => {
      const holdsFocus = panel?.contains(document.activeElement) ?? false;

      if (holdsFocus) {
        returnFocusToCalculator();
      }
    };
  }, []);

  const close = (event: MouseEvent<HTMLButtonElement>) => {
    const isPointerClick = event.detail !== KEYBOARD_CLICK_DETAIL;

    if (isPointerClick) {
      event.currentTarget.blur();
    }

    dispatch(closeExplanation());
  };

  return (
    <aside
      ref={panelRef}
      className={`${HISTORY_PANEL_CLASS} explanation-panel`}
      aria-labelledby={EXPLANATION_TITLE_ID}
    >
      <ExplanationContent terms={explanation.terms} closeRef={closeRef} onClose={close} />
    </aside>
  );
}
