import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';

import { SHEET_DRAGGING_CLASS } from './constants';
import { getDragOffset, isBackdropPress, isDragStart, shouldCloseSheet } from './utils';

/** Parameters of {@link useSheetDrag}. */
interface UseSheetDragParams {
  /** The sheet that follows the drag. */
  sheetRef: RefObject<HTMLElement | null>;
  /** Closes the sheet, once it is dragged far enough. */
  onClose: () => void;
  /**
   * Selector of the part of the sheet that scrolls, which a drag scrolls rather than moving the
   * sheet; none for a sheet that never scrolls.
   */
  scrollerSelector?: string;
}

/**
 * Lets the user drag a sheet down to close it (`Sheet` guideline): the sheet follows the pointer,
 * then closes from a quarter of its height, or slides back, as after a drag the browser cancels.
 * A press on a control or on the part that scrolls never drags it. The drag moves the sheet
 * without rendering again.
 *
 * @returns The `pointerdown` handler of the sheet.
 * @example const startDrag = useSheetDrag({ sheetRef, onClose, scrollerSelector: '.history__list' });
 */
export const useSheetDrag = ({ sheetRef, onClose, scrollerSelector }: UseSheetDragParams) => {
  return (event: ReactPointerEvent<HTMLElement>) => {
    const sheet = sheetRef.current;

    if (!sheet || !isDragStart({ event, scrollerSelector })) {
      return;
    }

    const startY = event.clientY;
    const { top, height } = sheet.getBoundingClientRect();

    // The scrim belongs to the dialog: a press on it closes the sheet, and never drags it.
    if (isBackdropPress({ clientY: startY, sheetTop: top })) {
      return;
    }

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
      sheet.classList.remove(SHEET_DRAGGING_CLASS);
      sheet.style.transform = '';

      if (isDropped && shouldCloseSheet({ offset, height })) {
        onClose();
      }
    };

    sheet.setPointerCapture?.(event.pointerId);
    sheet.classList.add(SHEET_DRAGGING_CLASS);
    sheet.addEventListener('pointermove', follow);
    sheet.addEventListener('pointerup', release);
    sheet.addEventListener('pointercancel', release);
  };
};
