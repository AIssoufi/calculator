import type { PointerEvent as ReactPointerEvent } from 'react';

import { SHEET_DRAGGING_CLASS } from './constants';
import { getDragOffset, isBackdropPress, isDragStart, shouldCloseSheet } from './utils';

/** Parameters of {@link createSheetDragHandler}. */
interface CreateSheetDragHandlerParams {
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
 * A plain function rather than a hook, since it calls no hook: a component may create the handler
 * on every render. The handler goes on the sheet itself, which it drags as the `currentTarget` of
 * the press, so that no ref is read during the render.
 *
 * @returns The `pointerdown` handler of the sheet, which does nothing outside an element.
 * @example
 * const startDrag = createSheetDragHandler({ onClose, scrollerSelector: '.history__list' });
 * <dialog onPointerDown={startDrag}>…</dialog>
 */
export const createSheetDragHandler = ({
  onClose,
  scrollerSelector
}: CreateSheetDragHandlerParams) => {
  return (event: ReactPointerEvent<HTMLElement>) => {
    const sheet: unknown = event.currentTarget;
    const isOnElement = sheet instanceof HTMLElement;

    if (!isOnElement || !isDragStart({ event, scrollerSelector })) {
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
