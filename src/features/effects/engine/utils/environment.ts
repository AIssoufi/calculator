import { REDUCED_MOTION_QUERY } from '../../constants';

/** What {@link watchElementSize} needs. */
interface WatchElementSizeParams {
  /** Element whose size is watched. */
  element: Element;
  /** Called when its size changes. */
  onResize: () => void;
}

/** What the watch of the system setting gives. */
export interface ReducedMotionWatch {
  /** Whether the system asks for less motion now. */
  matches: () => boolean;
  /** Stops the watch. */
  stop: () => void;
}

/**
 * Calls back when an element changes size: through a `ResizeObserver`, or the `resize` event of
 * the window where there is none.
 *
 * @returns A function that stops the watch.
 */
export const watchElementSize = ({ element, onResize }: WatchElementSizeParams): (() => void) => {
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => onResize());

    observer.observe(element);

    return () => observer.disconnect();
  }

  window.addEventListener('resize', onResize);

  return () => window.removeEventListener('resize', onResize);
};

/**
 * Watches `prefers-reduced-motion`, live: the callback receives whether the system asks for less
 * motion each time the setting changes. Without `matchMedia`, the system never asks for it.
 *
 * @param onChange - Called with the new value of the setting.
 * @returns The current value, and a function that stops the watch.
 */
export const watchReducedMotion = (onChange: (isReduced: boolean) => void): ReducedMotionWatch => {
  if (typeof window.matchMedia !== 'function') {
    return { matches: () => false, stop: () => undefined };
  }

  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  const handleChange = () => onChange(query.matches);

  query.addEventListener('change', handleChange);

  return {
    matches: () => query.matches,
    stop: () => query.removeEventListener('change', handleChange)
  };
};

/**
 * Calls back when the tab becomes visible again.
 *
 * @param onVisible - Called when the document stops being hidden.
 * @returns A function that stops the watch.
 */
export const watchVisibility = (onVisible: () => void): (() => void) => {
  const handleChange = () => {
    if (!document.hidden) {
      onVisible();
    }
  };

  document.addEventListener('visibilitychange', handleChange);

  return () => document.removeEventListener('visibilitychange', handleChange);
};

/**
 * Tells whether the system asks for less motion now.
 *
 * @returns Whether `prefers-reduced-motion: reduce` matches; `false` without `matchMedia`.
 */
export const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches;
