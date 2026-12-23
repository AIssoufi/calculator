import type { CursorPosition } from '../../../../../types';
import { toCursorPosition } from '../../../../hooks/useCursorRelay/utils';
import type { Box } from '../../../../hooks/useCursorRelay/utils';
import { KEY_SPOT, REST_SPOTS } from './constants';

/** Parameters of {@link placeDemoCursor}. */
export interface PlaceDemoCursorParams {
  /** Identifier of the person of the cursor. */
  personId: string;
  /** Box of the body of the calculator, which the position is measured from. */
  calcBox: Box;
  /** Box of its screen, where the cursor rests. */
  screenBox: Box;
  /** Box of the key that this person presses, or `null` while they press none. */
  keyBox: Box | null;
}

/**
 * Gives where the cursor of a person of the demonstration is: on the key that they press, otherwise
 * at its rest, on the empty side of the screen.
 *
 * @returns The position, as fractions of the body, or `null` for a person who has no place, or a
 * body without a size, whose cursor does not show.
 */
export const placeDemoCursor = ({
  personId,
  calcBox,
  screenBox,
  keyBox
}: PlaceDemoCursorParams): CursorPosition | null => {
  if (keyBox) {
    return toCursorPosition({
      box: calcBox,
      clientX: keyBox.left + keyBox.width * KEY_SPOT.x,
      clientY: keyBox.top + keyBox.height * KEY_SPOT.y
    });
  }

  const spot = REST_SPOTS[personId];

  if (!spot) {
    return null;
  }

  return toCursorPosition({
    box: calcBox,
    clientX: screenBox.left + spot.leftPx,
    clientY: screenBox.top + screenBox.height * spot.topRatio
  });
};
