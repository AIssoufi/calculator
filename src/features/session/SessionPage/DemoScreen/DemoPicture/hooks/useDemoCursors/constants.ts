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

/** Where a cursor points on the key that it presses, as fractions of the key (Demo mockup of #414). */
export const KEY_SPOT: Readonly<CursorPosition> = Object.freeze({ x: 0.55, y: 0.5 });

/**
 * Least height of the key under the point of a cursor, in pixels. The name hangs 35px under the
 * point, and the card of the guide starts 8px under the last keys: with less, the card would cover
 * the name on the keys that a low window makes smaller.
 */
export const MIN_ROOM_UNDER_POINT_PX = 28;
