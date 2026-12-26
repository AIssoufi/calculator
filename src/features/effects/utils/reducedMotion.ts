import { REDUCED_MOTION_QUERY } from '../constants';

/**
 * Tells whether the system asks for less motion now.
 *
 * @returns Whether `prefers-reduced-motion: reduce` matches; `false` without `matchMedia`.
 */
export const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches;
