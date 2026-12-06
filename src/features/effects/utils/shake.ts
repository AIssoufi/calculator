import { SHAKE_CYCLES } from '../constants';

/** What {@link buildShakeKeyframes} needs. */
interface BuildShakeKeyframesParams {
  /** Distance of each move, in CSS pixels: the `shake-distance` token. */
  distance: number;
  /** Number of moves left then right. @default SHAKE_CYCLES */
  cycles?: number;
}

/** What {@link shakeElement} needs. */
interface ShakeElementParams {
  /** Element to shake: the screen. */
  element: Element;
  /** Distance of each move, in CSS pixels: the `shake-distance` token. */
  distance: number;
  /** Duration of the whole shake, in milliseconds: the `dur-shake` token. */
  duration: number;
}

/**
 * Builds the keyframes of a shake: from rest, left then right as many times as asked, then back to
 * rest.
 *
 * @returns The keyframes of the Web Animations API; none for a distance or a number of cycles that
 * is not a positive number.
 *
 * @example
 * buildShakeKeyframes({ distance: 6, cycles: 1 });
 * // [{ transform: 'translateX(0px)' }, { … '-6px' }, { … '6px' }, { … '0px' }]
 */
export const buildShakeKeyframes = ({
  distance,
  cycles = SHAKE_CYCLES
}: BuildShakeKeyframesParams): Keyframe[] => {
  const isShakeVisible = distance > 0 && cycles >= 1 && Number.isFinite(distance * cycles);

  if (!isShakeVisible) {
    return [];
  }

  const toKeyframe = (offset: number) => ({ transform: `translateX(${offset}px)` });
  const moves = Array.from({ length: Math.floor(cycles) }, () => [-distance, distance]).flat();

  return [0, ...moves, 0].map(toKeyframe);
};

/**
 * Shakes an element with the Web Animations API, which leaves its style as it was at the end.
 * Does nothing where the browser lacks the API, or for an empty shake.
 *
 * @returns Whether the shake started.
 */
export const shakeElement = ({ element, distance, duration }: ShakeElementParams): boolean => {
  const keyframes = buildShakeKeyframes({ distance });
  const canAnimate = typeof element.animate === 'function' && duration > 0;

  if (!canAnimate || keyframes.length === 0) {
    return false;
  }

  element.animate(keyframes, { duration });

  return true;
};
