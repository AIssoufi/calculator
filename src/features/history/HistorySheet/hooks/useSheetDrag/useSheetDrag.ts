import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';

import { getDragOffset, isDragStart, shouldCloseSheet } from '../../utils';

/** Parameters of {@link useSheetDrag}. */
interface UseSheetDragParams {
  /** The sheet that follows the drag. */
  sheetRef: RefObject<HTMLElement | null>;
  /** Closes the sheet, once it is dragged far enough. */
  onClose: () => void;
}

/** Class of the sheet while it follows a drag, without its transition. */
const DRAGGING_CLASS = 'is-dragging';

/**
 * Lets the user drag the sheet down to close it (fiche Sheet): the sheet follows the pointer, then
 * closes from a quarter of its height, or slides back, as after a drag the browser cancels. The
 * drag moves the sheet without rendering again.
 *
 * @returns The `pointerdown` handler of the sheet.
 * @example const startDrag = useSheetDrag({ sheetRef, onClose });
 */
export const useSheetDrag = ({ sheetRef, onClose }: UseSheetDragParams) => {
  return (event: ReactPointerEvent<HTMLElement>) => {
    const sheet = sheetRef.current;

    if (!sheet || !isDragStart(event)) {
      return;
    }

    const startY = event.clientY;
    const { height } = sheet.getBoundingClientRect();
    let offset = 0;

    const follow = (moveEvent: PointerEvent) => {
      offset = getDragOffset({ startY, currentY: moveEvent.clientY });
      sheet.style.transform = `translateY(${offset}px)`;
    };
    const release = (endEvent: PointerEvent) => {
      const isDropped = endEvent.type === 'pointerup';

      sheet.removeEventListener('pointermove', follow);
      sheet.removeEventListener('pointerup', release);
      sheet.removeEventListener('pointercancel', release);
      sheet.classList.remove(DRAGGING_CLASS);
      sheet.style.transform = '';

      if (isDropped && shouldCloseSheet({ offset, height })) {
        onClose();
      }
    };

    sheet.setPointerCapture?.(event.pointerId);
    sheet.classList.add(DRAGGING_CLASS);
    sheet.addEventListener('pointermove', follow);
    sheet.addEventListener('pointerup', release);
    sheet.addEventListener('pointercancel', release);
  };
};
