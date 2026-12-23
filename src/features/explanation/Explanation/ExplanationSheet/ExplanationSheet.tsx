import { useEffect, useRef, type MouseEvent, type SyntheticEvent } from 'react';

import { useAppDispatch } from '../../../../app/hooks';
import { createSheetDragHandler, isBackdropPress } from '../../../../utils/sheetDrag';
import { closeExplanation } from '../../../history/viewSlice';
import { Toast } from '../../../toast/Toast';
import { EXPLANATION_BODY_CLASS, EXPLANATION_TITLE_ID } from '../../constants';
import type { OpenedExplanation } from '../../types';
import { returnFocusToCalculator } from '../../utils';
import { ExplanationContent } from '../ExplanationContent';
import './ExplanationSheet.css';

/** Props of {@link ExplanationSheet}. */
interface ExplanationSheetProps {
  /** What it explains. @default the rule and its example */
  explanation?: Pick<OpenedExplanation, 'terms'>;
}

/** The explanation of the rule alone. */
const DEFAULT_EXPLANATION: Pick<OpenedExplanation, 'terms'> = Object.freeze({ terms: [] });

/**
 * Renders the explanation in a sheet that rises from the bottom, on a tablet or a phone
 * (OrderMobileOpen and OrderLandscapeOpen mockups), as the history does: a modal dialog named by its
 * title, above the scrim, which gives the focus to « Fermer ». « Fermer », Escape, a press on the
 * scrim or a drag downwards close it, and the focus goes back to the button of the screen, or to
 * `=`. A toast shows above it. Must be rendered inside a react-redux `<Provider>`.
 */
export function ExplanationSheet({ explanation = DEFAULT_EXPLANATION }: ExplanationSheetProps) {
  const sheetRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dispatch = useAppDispatch();

  const close = () => {
    dispatch(closeExplanation());
  };

  const startDrag = createSheetDragHandler({
    onClose: close,
    scrollerSelector: `.${EXPLANATION_BODY_CLASS}`
  });

  useEffect(() => {
    const sheet = sheetRef.current;

    if (sheet && !sheet.open) {
      sheet.showModal();
    }

    closeRef.current?.focus();

    return returnFocusToCalculator;
  }, []);

  const cancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    close();
  };

  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    const isOnDialog = event.target === event.currentTarget;
    const sheetTop = event.currentTarget.getBoundingClientRect().top;

    if (isOnDialog && isBackdropPress({ clientY: event.clientY, sheetTop })) {
      close();
    }
  };

  return (
    <dialog
      ref={sheetRef}
      className="e-sheet explanation-sheet"
      aria-labelledby={EXPLANATION_TITLE_ID}
      onCancel={cancel}
      onClick={closeOnBackdrop}
      onPointerDown={startDrag}
    >
      <div className="e-sheet__handle" aria-hidden="true" />
      <ExplanationContent terms={explanation.terms} closeRef={closeRef} onClose={close} />
      <Toast inSheet />
    </dialog>
  );
}
