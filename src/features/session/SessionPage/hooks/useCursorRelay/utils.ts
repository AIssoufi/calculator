import type { CursorPosition } from '../../../types';

/** The box of an element, as `getBoundingClientRect` gives it. */
export type Box = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;

/** Parameters of {@link toCursorPosition}. */
export interface ToCursorPositionParams {
  /** The box of the body of the calculator, in the coordinates of the window. */
  box: Box;
  /** Horizontal position of the pointer in the window, as `clientX`. */
  clientX: number;
  /** Vertical position of the pointer in the window, as `clientY`. */
  clientY: number;
}

/**
 * Gives where the pointer is over the body of the calculator, in fractions of its width and its
 * height from its top left corner, as a session sends the cursors (decision 0016).
 *
 * @returns The point, its edges included, or `null` for a pointer outside the box, an empty box, or
 * a value that is not a finite number.
 * @example
 * const box = { left: 100, top: 50, width: 400, height: 600 };
 * toCursorPosition({ box, clientX: 300, clientY: 200 });
 * // { x: 0.5, y: 0.25 }
 */
export const toCursorPosition = ({
  box,
  clientX,
  clientY
}: ToCursorPositionParams): CursorPosition | null => {
  const hasArea = box.width > 0 && box.height > 0 && Number.isFinite(box.width * box.height);

  if (!hasArea) {
    return null;
  }

  const x = (clientX - box.left) / box.width;
  const y = (clientY - box.top) / box.height;
  const isInside = x >= 0 && x <= 1 && y >= 0 && y <= 1;

  return isInside ? { x, y } : null;
};
