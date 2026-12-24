import { IGNORED_PRESS_ATTRIBUTE, MAIN_BUTTON, NO_CLICK_COUNT, PRESS_EVENTS } from './constants';
import { isRepeatPress, readPress, type Press } from './utils';

/**
 * Ignores, on the whole page, the second press of a double press that has just closed or opened a
 * screen, so that it never reaches the key, the field or the link that this screen covered, nor the
 * backdrop or a button of the dialog that has just opened (decisions of #442, #446 and #459).
 * Neither the keyboard nor several presses on a button that stays are concerned.
 *
 * A press is judged once, as it starts, since the browser moves the focus before the click; the
 * answer holds until its click, even when it lasts or slides away. An ignored press does nothing:
 * no click, no focus, no selected text, no look of a pressed key, and it does not restart the
 * delay. It may still scroll the page.
 *
 * @returns Stops listening to the page.
 * @example
 * const stopGuarding = guardRepeatPresses();
 */
export const guardRepeatPresses = () => {
  const root = document.documentElement;
  let previousPress: Press | null = null;
  let isIgnoring = false;

  const judge = (event: PointerEvent) => {
    // A second finger is part of the press of the first one.
    if (!event.isPrimary) {
      return;
    }

    const isMainButton = event.button === MAIN_BUTTON;

    isIgnoring = isMainButton && isRepeatPress({ press: readPress(event), previousPress });
    root.toggleAttribute(IGNORED_PRESS_ATTRIBUTE, isIgnoring);

    // Its default action stays, so that a finger can scroll the page.
    if (isIgnoring) {
      event.stopPropagation();
    }
  };

  const follow = (event: MouseEvent) => {
    const isFromKeyboard = event.detail === NO_CLICK_COUNT;

    if (isFromKeyboard) {
      return;
    }

    if (isIgnoring) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (event.type === 'click') {
      previousPress = readPress(event);
    }
  };

  // Without this, the browser leaves the key under a finger lit by its `:hover` style. A finger that
  // scrolled the page has nothing left to cancel.
  const cancelTouch = (event: TouchEvent) => {
    const isCancelable = isIgnoring && event.cancelable;

    if (isCancelable) {
      event.preventDefault();
    }
  };

  // A finger leaves its key pressed for a moment after its click, so the look of an ignored press
  // is held back until the next press, or until the keyboard, which may press a key too.
  const showPresses = () => root.removeAttribute(IGNORED_PRESS_ATTRIBUTE);

  const listening = new AbortController();
  const options = { capture: true, passive: false, signal: listening.signal };

  document.addEventListener('pointerdown', judge, options);
  document.addEventListener('touchend', cancelTouch, options);
  PRESS_EVENTS.forEach(type => document.addEventListener(type, follow, options));
  document.addEventListener('keydown', showPresses, options);

  return () => {
    listening.abort();
    showPresses();
  };
};
