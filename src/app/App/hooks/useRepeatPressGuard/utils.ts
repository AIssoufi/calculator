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

/**
 * Tells whether a press only repeats the one before it, whose screen has closed since: soon after
 * it, at the same place, while what the first press touched is off the page or hidden.
 *
 * @returns `true` for a press to ignore, since it would reach what the closed screen uncovered.
 */
export const isRepeatPress = ({ press, previousPress = null }: IsRepeatPressParams) => {
  if (!previousPress?.element) {
    return false;
  }

  const { time, x, y, element } = previousPress;
  const isSoon = press.time - time < REPEAT_PRESS_DELAY_MS;
  const isSamePlace = Math.hypot(press.x - x, press.y - y) <= REPEAT_PRESS_DISTANCE_PX;
  const isOffScreen = element.getClientRects().length === 0;

  return isSoon && isSamePlace && isOffScreen;
};
