import { useEffect, useLayoutEffect, useRef, type MouseEvent, type SyntheticEvent } from 'react';

import { useAppDispatch } from '../../../app/hooks';
import { getTexts } from '../../language/language';
import { Toast } from '../../toast/Toast';
import {
  HISTORY_BUTTON_SELECTOR,
  HISTORY_LIST_SELECTOR,
  HISTORY_SHEET_CLASS,
  NOTE_FIELD_SELECTOR
} from '../constants';
import HistoryContent from '../HistoryContent/HistoryContent';
import { HISTORY_TEXTS } from '../texts';
import { closeHistorySheet } from '../viewSlice';
import { createSheetDragHandler, isBackdropPress } from '../../../utils/sheetDrag';
import { SHEET_INITIAL_FOCUS_SELECTOR } from './constants';
import './HistorySheet.css';

/**
 * Renders the history in a sheet that rises from the bottom, on a tablet or a phone (`Sheet`
 * guideline, MobileHistory mockup): a modal dialog above the scrim, which traps the focus.
 * « Fermer », Escape, a press on the scrim or a drag downwards close it, and the focus goes back to
 * the button that opened it, or to « Historique » once that button is gone. A toast shows above it.
 * Must be rendered inside a react-redux `<Provider>`.
 */
export function HistorySheet() {
  const sheetRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<Element | null>(null);
  const dispatch = useAppDispatch();

  const close = () => {
    dispatch(closeHistorySheet());
  };

  const startDrag = createSheetDragHandler({
    onClose: close,
    scrollerSelector: HISTORY_LIST_SELECTOR
  });

  // Before any effect of the content: the field of a note, opened by the chip « Ajouter une note »,
  // takes the focus in its own effect, which runs before the one below.
  useLayoutEffect(() => {
    openerRef.current ??= document.activeElement;
  }, []);

  useEffect(() => {
    const sheet = sheetRef.current;

    if (sheet && !sheet.open) {
      sheet.showModal();
      const initialFocus =
        sheet.querySelector<HTMLElement>(NOTE_FIELD_SELECTOR) ??
        sheet.querySelector<HTMLElement>(SHEET_INITIAL_FOCUS_SELECTOR);

      initialFocus?.focus();
    }

    return () => {
      const opener = openerRef.current;
      const isOpenerShown = opener instanceof HTMLElement && opener.isConnected;
      // The chip « Ajouter une note » leaves the page once its note is saved: « Historique » then
      // takes the focus back.
      const focusTarget = isOpenerShown
        ? opener
        : document.querySelector<HTMLElement>(HISTORY_BUTTON_SELECTOR);

      focusTarget?.focus();
    };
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
      className={`e-sheet ${HISTORY_SHEET_CLASS}`}
      aria-label={getTexts(HISTORY_TEXTS).label}
      onCancel={cancel}
      onClick={closeOnBackdrop}
      onPointerDown={startDrag}
    >
      <div className="e-sheet__handle" aria-hidden="true" />
      <HistoryContent onClose={close} />
      <Toast inSheet />
    </dialog>
  );
}
