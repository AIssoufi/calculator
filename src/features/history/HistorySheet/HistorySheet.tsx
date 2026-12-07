import { useEffect, useRef, type MouseEvent, type SyntheticEvent } from 'react';

import { useAppDispatch } from '../../../app/hooks';
import { Toast } from '../../toast/Toast';
import { HISTORY_LABEL, NOTE_FIELD_SELECTOR } from '../constants';
import HistoryContent from '../HistoryContent/HistoryContent';
import { closeHistorySheet } from '../viewSlice';
import { useSheetDrag } from './hooks/useSheetDrag';
import { SHEET_INITIAL_FOCUS_SELECTOR } from './constants';
import { isBackdropPress } from './utils';
import './HistorySheet.css';

/**
 * Renders the history in a sheet that rises from the bottom, on a tablet or a phone (`Sheet`
 * guideline, MobileHistory mockup): a modal dialog above the scrim, which traps the focus.
 * « Fermer », Escape, a press on the scrim or a drag downwards close it, and the focus goes back to
 * the button that opened it. A toast shows above it. Must be rendered inside a react-redux
 * `<Provider>`.
 */
export function HistorySheet() {
  const sheetRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<Element | null>(null);
  const dispatch = useAppDispatch();

  const close = () => {
    dispatch(closeHistorySheet());
  };

  const startDrag = useSheetDrag({ sheetRef, onClose: close });

  useEffect(() => {
    const sheet = sheetRef.current;
    openerRef.current ??= document.activeElement;

    if (sheet && !sheet.open) {
      sheet.showModal();
      const initialFocus =
        sheet.querySelector<HTMLElement>(NOTE_FIELD_SELECTOR) ??
        sheet.querySelector<HTMLElement>(SHEET_INITIAL_FOCUS_SELECTOR);

      initialFocus?.focus();
    }

    return () => {
      const opener = openerRef.current;

      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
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
      className="e-sheet history-sheet"
      aria-label={HISTORY_LABEL}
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
