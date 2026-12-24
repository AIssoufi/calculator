import {
  PRESSED_ELEMENT_SELECTOR,
  REPEAT_PRESS_DELAY_MS,
  REPEAT_PRESS_DISTANCE_PX
} from './constants';

/** A press of a finger, a mouse or a pen. */
export interface Press {
  /** Time of the press, in milliseconds since the page opened. */
  time: number;
  /** Distance from the left edge of the window, in pixels. */
  x: number;
  /** Distance from the top edge of the window, in pixels. */
  y: number;
  /** Button, link or dialog that the press touches, `null` for none. */
  element: HTMLElement | null;
}

/**
 * Reads the press of a pointer from its start or from its click.
 *
 * @param event - `pointerdown` or `click` event.
 * @returns The press, with the button, the link or the dialog that it touches.
 */
export const readPress = ({ timeStamp, clientX, clientY, target }: MouseEvent): Press => ({
  time: timeStamp,
  x: clientX,
  y: clientY,
  element: target instanceof Element ? target.closest<HTMLElement>(PRESSED_ELEMENT_SELECTOR) : null
});

/** Parameters of {@link isRepeatPress}. */
interface IsRepeatPressParams {
  /** Press to judge. */
  press: Press;
  /** Press before it that was not ignored, `null` for the first one. @default null */
  previousPress?: Press | null;
}

/** Parameters of {@link isInNewDialog}. */
interface IsInNewDialogParams {
  /** What the press touches, `null` for no button, link or dialog. */
  element: HTMLElement | null;
  /** What the press before it touched, `null` for no button, link or dialog. */
  previousElement: HTMLElement | null;
}

/**
 * Tells whether a press falls in a dialog that has opened since the press before it. An open modal
 * dialog makes the rest of the page inert: a press before it that is outside it came first.
 */
const isInNewDialog = ({ element, previousElement }: IsInNewDialogParams): boolean => {
  const dialog = element?.closest('dialog') ?? null;

  return dialog !== null && !dialog.contains(previousElement);
};

/**
 * Tells whether a press only repeats the one before it, which has just closed or opened a screen:
 * soon after it, at the same place, while what the first press touched is off the page or hidden,
 * or while the press falls in a dialog, backdrop included, that does not contain it.
 *
 * @returns `true` for a press to ignore, since it would reach what was not there when it was meant:
 * what the closed screen uncovered, or the dialog that has just opened.
 */
export const isRepeatPress = ({ press, previousPress = null }: IsRepeatPressParams) => {
  if (!previousPress) {
    return false;
  }

  const { time, x, y, element: previousElement } = previousPress;
  const isSoon = press.time - time < REPEAT_PRESS_DELAY_MS;
  const isSamePlace = Math.hypot(press.x - x, press.y - y) <= REPEAT_PRESS_DISTANCE_PX;
  const isAfterClosing = previousElement?.getClientRects().length === 0;
  const isAfterOpening = isInNewDialog({ element: press.element, previousElement });

  return isSoon && isSamePlace && (isAfterClosing || isAfterOpening);
};
