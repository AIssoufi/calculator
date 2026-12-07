import { BP_TALL } from './constants';

/**
 * Tells whether a window shows the chip « Ajouter une note » under the result: at least `bp-tall`
 * high, where the chip leaves the keys still (journal J93).
 *
 * @param viewport - Size of the window, in CSS pixels.
 * @returns Whether the screen shows the chip after `=`.
 */
export const holdsChip = ({ height }: { width: number; height: number }): boolean =>
  height >= BP_TALL;
