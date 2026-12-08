import { type RefObject, useEffect, useRef } from 'react';

/**
 * Moves the focus to an element once it is rendered, such as the heading of a screen that replaces
 * another one, so that a screen reader reads the new screen from its start and the keyboard
 * continues from there. The element takes `tabIndex={-1}` when it cannot hold the focus otherwise.
 *
 * @returns The ref to give the element.
 */
export const useFocusOnMount = <T extends HTMLElement>(): RefObject<T | null> => {
  const ref = useRef<T>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return ref;
};
