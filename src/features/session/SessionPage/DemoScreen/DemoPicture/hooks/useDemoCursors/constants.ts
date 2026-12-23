import type { CursorPosition } from '../../../../../types';
import { HYPATIE, PYTHAGORE } from '../../../constants';
import type { RestSpot } from './types';

/** Height of the screen that the Demo mockup of #414 places the cursors on, in pixels. */
const MOCKUP_SCREEN_HEIGHT_PX = 164;

/**
 * Where the cursor of each person rests, by their identifier: on the empty side of the screen, one
 * beside the other, over no key and no number (Demo mockup of #414).
 */
export const REST_SPOTS: Readonly<Record<string, RestSpot>> = Object.freeze({
  [PYTHAGORE.id]: { leftPx: 20, topRatio: 62 / MOCKUP_SCREEN_HEIGHT_PX },
  [HYPATIE.id]: { leftPx: 96, topRatio: 104 / MOCKUP_SCREEN_HEIGHT_PX }
});

/** Where a cursor points on the key that it presses, as fractions of the key. */
export const KEY_SPOT: Readonly<CursorPosition> = Object.freeze({ x: 0.55, y: 0.5 });
