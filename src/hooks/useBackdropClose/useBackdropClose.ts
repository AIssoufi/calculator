import { useRef, type MouseEvent } from 'react';

import { isBackdropPoint } from './utils';

/** Parameters of {@link useBackdropClose}. */
interface UseBackdropCloseParams {
  /** Closes the dialog, once a press starts and ends on its backdrop. */
  onClose: () => void;
}

/** The handlers of the dialog that {@link useBackdropClose} gives. */
interface BackdropCloseHandlers {
  /** `pointerdown` handler of the dialog, which notes where a press starts. */
  onPointerDown: (event: MouseEvent<HTMLDialogElement>) => void;
  /** `click` handler of the dialog, which closes it after a press on the backdrop. */
  onClick: (event: MouseEvent<HTMLDialogElement>) => void;
}

/**
 * Closes a modal dialog with a press beside it, on its backdrop (WAI-ARIA dialog pattern of the
 * design system README). A press that starts in the dialog, such as the selection of a text, and
 * ends beside it closes nothing: only a press that starts and ends on the backdrop does.
 *
 * @returns The `pointerdown` and `click` handlers of the dialog.
 * @example const { onPointerDown, onClick } = useBackdropClose({ onClose: close });
 */
export const useBackdropClose = ({ onClose }: UseBackdropCloseParams): BackdropCloseHandlers => {
  const isBackdropPressRef = useRef(false);

  const isOnBackdrop = (event: MouseEvent<HTMLDialogElement>) =>
    isBackdropPoint({
      dialog: event.currentTarget,
      target: event.target,
      clientX: event.clientX,
      clientY: event.clientY
    });

  const onPointerDown = (event: MouseEvent<HTMLDialogElement>) => {
    isBackdropPressRef.current = isOnBackdrop(event);
  };

  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    const isBackdropPress = isBackdropPressRef.current && isOnBackdrop(event);

    isBackdropPressRef.current = false;

    if (isBackdropPress) {
      onClose();
    }
  };

  return { onPointerDown, onClick };
};
