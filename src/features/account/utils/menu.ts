import { OPEN_LAYER_SELECTOR } from '../../shortcuts/constants';
import type { MenuFocus } from '../types';

/** Parameters of {@link getMenuItemIndex}. */
interface GetMenuItemIndexParams {
  /** The key pressed, as `KeyboardEvent.key`. */
  key: string;
  /** The index of the item that has the focus, `-1` when none has it. */
  current: number;
  /** The number of items of the menu. */
  count: number;
}

/** The keys of a menu button that open its menu, and the item each one focuses (WAI-ARIA). */
const OPENING_KEYS: Readonly<Record<string, MenuFocus>> = Object.freeze({
  ArrowDown: 'first',
  ArrowUp: 'last'
});

/**
 * Gives the item of a menu that a key moves the focus to, on the WAI-ARIA menu pattern: the arrows
 * go down and up, from the last item back to the first and the other way round, Home and End go
 * to the first and the last item.
 *
 * @param params - The key, the item that has the focus and the number of items.
 * @returns The index of the item to focus, or `null` for another key or a menu without items.
 * @example
 * getMenuItemIndex({ key: 'ArrowDown', current: 2, count: 3 }); // 0
 */
export const getMenuItemIndex = ({ key, current, count }: GetMenuItemIndexParams) => {
  const hasItems = Number.isInteger(count) && count > 0;

  if (!hasItems) {
    return null;
  }

  const isFocusInMenu = Number.isInteger(current) && current >= 0 && current < count;

  switch (key) {
    case 'ArrowDown':
      return isFocusInMenu ? (current + 1) % count : 0;
    case 'ArrowUp':
      return isFocusInMenu ? (current - 1 + count) % count : count - 1;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
};

/**
 * Gives the item that a key on a menu button opens its menu on: ArrowDown the first, ArrowUp the
 * last (WAI-ARIA menu button). Enter and Space press the button, which opens it on the first.
 *
 * @param key - The key pressed, as `KeyboardEvent.key`.
 * @returns The item to focus, or `null` for a key that does not open the menu.
 */
export const getMenuOpeningFocus = (key: string): MenuFocus | null =>
  Object.hasOwn(OPENING_KEYS, key) ? OPENING_KEYS[key] : null;

/**
 * Tells whether a dialog that opened above a menu covers it, and then takes Escape in its place. The
 * dialog that holds the menu, such as the sheet of the history, does not cover it.
 *
 * @param container - The element that holds the menu; anything other than an element is covered by
 *   nothing.
 * @returns Whether something is open in the document that neither holds the container nor is in it.
 */
export const isMenuCovered = (container: unknown): boolean => {
  if (!(container instanceof Element)) {
    return false;
  }

  const layers = [...container.ownerDocument.querySelectorAll(OPEN_LAYER_SELECTOR)];

  return layers.some(layer => {
    const isSameLayer = layer.contains(container) || container.contains(layer);

    return !isSameLayer;
  });
};
