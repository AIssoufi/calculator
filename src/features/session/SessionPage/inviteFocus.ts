import { INVITE_OPENER_SELECTOR } from './constants';

/**
 * Tells whether an element holds the focus of its document.
 *
 * @param element - The element, or `null`.
 * @returns `false` for `null`.
 */
export const isFocused = (element: Element | null): boolean =>
  element !== null && element === element.ownerDocument.activeElement;

/**
 * Gives the focus to an element, and tells whether it took it: one that is hidden, inert, disabled
 * or out of the page does not.
 *
 * @param element - The element.
 * @returns Whether the element holds the focus now.
 */
export const takesFocus = (element: HTMLElement): boolean => {
  element.focus();

  return isFocused(element);
};

/**
 * Gives the focus to the first button of a page that opens Inviter and can take it: « Inviter » of
 * the header, or « Inviter quelqu'un d'autre » under the keys of a phone, whose header hides the
 * first one.
 *
 * @param root - The document of the page.
 * @returns The button that took the focus, or `null` when none could, which leaves the focus where
 * it is.
 * @example
 * focusInviteOpener(document); // <button class="e-chip invite-button …">, on a desktop
 */
export const focusInviteOpener = (root: Document): HTMLElement | null =>
  [...root.querySelectorAll<HTMLElement>(INVITE_OPENER_SELECTOR)].find(takesFocus) ?? null;
