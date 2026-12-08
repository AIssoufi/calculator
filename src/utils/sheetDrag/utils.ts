import { SHEET_CLOSING_SHARE, SHEET_CONTROL_SELECTOR } from './constants';

/** Parameters of {@link getDragOffset}. */
interface GetDragOffsetParams {
  /** Height of the pointer when the drag started, in CSS pixels from the top of the window. */
  startY: number;
  /** Height of the pointer now. */
  currentY: number;
}

/**
 * Gives how far the sheet follows a drag: downwards only, since it never rises above its place.
 *
 * @returns The offset in CSS pixels, 0 or more; 0 for a value that is not a number.
 * @example getDragOffset({ startY: 300, currentY: 420 }) // 120
 */
export const getDragOffset = ({ startY, currentY }: GetDragOffsetParams): number => {
  const offset = currentY - startY;

  return Number.isFinite(offset) ? Math.max(0, offset) : 0;
};

/** Parameters of {@link shouldCloseSheet}. */
interface ShouldCloseSheetParams {
  /** How far the sheet was dragged down, in CSS pixels. */
  offset: number;
  /** Height of the sheet, in CSS pixels. */
  height: number;
}

/**
 * Tells whether a drag released at an offset closes the sheet: from {@link SHEET_CLOSING_SHARE} of
 * its height (journal J71); a shorter drag lets it slide back.
 *
 * @returns Whether the sheet closes.
 * @example shouldCloseSheet({ offset: 200, height: 700 }) // true
 */
export const shouldCloseSheet = ({ offset, height }: ShouldCloseSheetParams): boolean =>
  height > 0 && offset >= height * SHEET_CLOSING_SHARE;

/** Parameters of {@link isInside}. */
interface IsInsideParams {
  /** What a press fell on, an element or not. */
  target: EventTarget | null;
  /** Selector of the elements to look for, around the target. */
  selector: string;
}

/**
 * Tells whether a press fell on an element that matches a selector, or inside one: never for a
 * target that is not an element, nor for an empty or malformed selector.
 *
 * @returns Whether the target or one of its ancestors matches.
 */
const isInside = ({ target, selector }: IsInsideParams): boolean => {
  const isElement = target instanceof Element;
  const hasSelector = typeof selector === 'string' && selector.trim() !== '';

  if (!isElement || !hasSelector) {
    return false;
  }

  try {
    return target.closest(selector) !== null;
  } catch {
    return false;
  }
};

/** Parameters of {@link isDragStart}. */
interface IsDragStartParams {
  /** The `pointerdown` event. */
  event: Pick<PointerEvent, 'button' | 'target'>;
  /**
   * Selector of the part of the sheet that scrolls, where a drag scrolls it rather than moving the
   * sheet, such as the list of the history; none for a sheet that never scrolls.
   */
  scrollerSelector?: string;
}

/**
 * Tells whether a press can start a drag of the sheet: with the main button or a finger, outside
 * the buttons, the fields, the links and the part that scrolls.
 *
 * @returns Whether the press drags the sheet.
 * @example isDragStart({ event, scrollerSelector: '.history__list' })
 */
export const isDragStart = ({ event, scrollerSelector = '' }: IsDragStartParams): boolean => {
  const { button, target } = event;
  const isMainButton = button === 0;
  const isOnControl = isInside({ target, selector: SHEET_CONTROL_SELECTOR });
  const isOnScroller = isInside({ target, selector: scrollerSelector });

  return isMainButton && !isOnControl && !isOnScroller;
};

/** Parameters of {@link isBackdropPress}. */
interface IsBackdropPressParams {
  /** Height of the press, in CSS pixels from the top of the window. */
  clientY: number;
  /** Top of the sheet, as `getBoundingClientRect` gives it. */
  sheetTop: number;
}

/**
 * Tells whether a press on the dialog fell on its backdrop, the scrim above the sheet, which the
 * browser gives to the dialog itself.
 *
 * @returns Whether the press is above the sheet.
 */
export const isBackdropPress = ({ clientY, sheetTop }: IsBackdropPressParams): boolean =>
  clientY < sheetTop;
