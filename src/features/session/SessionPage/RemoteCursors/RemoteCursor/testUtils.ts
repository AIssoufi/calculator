import { vi } from 'vitest';

/** A cursor whose place and glide the test sets, on a page that jsdom does not lay out. */
export interface FakeCursorPlace {
  /** Where the cursor is, in pixels from the left of the window. */
  left: number;
  /** Whether the cursor glides to its place. */
  isGliding: boolean;
}

/**
 * Sets the width of the window, which jsdom leaves at 0. `vi.restoreAllMocks` gives it back.
 *
 * @param width - The width, in pixels.
 */
export const setWindowWidth = (width: number) => {
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(width);
};

/**
 * Gives a cursor a place that the test changes.
 *
 * @param cursor - The element of the cursor.
 * @returns The place, at the left edge and still at first: a change counts at the next measure.
 */
export const placeCursor = (cursor: HTMLElement): FakeCursorPlace => {
  const place: FakeCursorPlace = { left: 0, isGliding: false };

  cursor.getBoundingClientRect = () => new DOMRect(place.left, 0, 0, 0);
  cursor.getAnimations = () => (place.isGliding ? [{} as Animation] : []);

  return place;
};
