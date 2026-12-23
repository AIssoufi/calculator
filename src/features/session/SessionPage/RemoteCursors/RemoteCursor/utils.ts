import { FLAG_ROOM_PX } from './constants';

/** Parameters of {@link isNearRightEdge}. */
export interface IsNearRightEdgeParams {
  /** Where the cursor is, in pixels from the left of the window. */
  cursorLeft: number;
  /** Width of the window, without its scroll bar, in pixels. */
  windowWidth: number;
}

/**
 * Tells whether a cursor is too close to the right edge of the window for its label to hold there,
 * however short the first name is (decision of #440).
 *
 * @returns Whether less than `FLAG_ROOM_PX` is left between the cursor and the edge.
 * @example
 * isNearRightEdge({ cursorLeft: 274, windowWidth: 320 }); // true: 46 pixels are left
 */
export const isNearRightEdge = ({ cursorLeft, windowWidth }: IsNearRightEdgeParams): boolean =>
  windowWidth - cursorLeft < FLAG_ROOM_PX;

/**
 * Tells whether a transition or an animation moves an element now.
 *
 * @param element - The element.
 * @returns Whether one runs; `false` in a browser that cannot tell.
 */
export const isMoving = (element: Element): boolean =>
  typeof element.getAnimations === 'function' && element.getAnimations().length > 0;
