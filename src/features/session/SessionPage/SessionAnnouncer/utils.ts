import type { RootState } from '../../../../app/types';
import { selectDisplayValue, selectHasError } from '../../../calculator/calculatorSlice';
import { formatDisplayNumber } from '../../../calculator/format';
import { CAN_CALCULATE_ANNOUNCEMENT, READ_ONLY_ANNOUNCEMENT } from './constants';
import type { Rights, RightsMemory } from './types';

/**
 * Selects what a shared session announces to screen readers: the result of a calculation once `=`
 * gives it, or the error that the screen shows, as the screen writes them, and nothing while a
 * number is typed, here or by another participant.
 *
 * @param state - Root state of the store.
 * @returns The text of the screen after `=` or during an error, an empty text otherwise.
 * @example
 * selectAnnouncement({ calculator: stateAfter(['digit-2', 'operator-+', 'digit-3', 'equals']) }); // '5'
 * selectAnnouncement({ calculator: stateAfter(['digit-2']) }); // ''
 */
export const selectAnnouncement = (state: Pick<RootState, 'calculator'>): string => {
  const isResultShown = state.calculator.engine.justEvaluated || selectHasError(state);

  return isResultShown ? formatDisplayNumber(selectDisplayValue(state)) : '';
};

/** Parameters of {@link followRights}. */
export interface FollowRightsParams extends Rights {
  /** What the announcer remembers of the rights before. */
  memory: RightsMemory;
}

/** Gives the sentence that says the rights of a browser that is online. */
const getRightsAnnouncement = ({ memory, isReadOnly }: Omit<FollowRightsParams, 'isOnline'>) => {
  if (isReadOnly) {
    return READ_ONLY_ANNOUNCEMENT;
  }

  return memory.wasReadOnly ? CAN_CALCULATE_ANNOUNCEMENT : memory.announcement;
};

/**
 * Follows the rights of this browser in the session. A lost connection says nothing, but empties
 * the sentence, so that the same one is said again once the connection is back; it keeps whether
 * the browser could only watch, to say then that it may calculate.
 *
 * @returns The new memory, the same object when nothing changes.
 * @example
 * followRights({ memory: INITIAL_RIGHTS_MEMORY, isOnline: true, isReadOnly: true });
 * // { wasReadOnly: true, announcement: 'Lecture seule. Les touches sont désactivées.' }
 */
export const followRights = ({
  memory,
  isOnline,
  isReadOnly
}: FollowRightsParams): RightsMemory => {
  const wasReadOnly = isOnline ? isReadOnly : memory.wasReadOnly;
  const announcement = isOnline ? getRightsAnnouncement({ memory, isReadOnly }) : '';
  const isUnchanged = wasReadOnly === memory.wasReadOnly && announcement === memory.announcement;

  return isUnchanged ? memory : { wasReadOnly, announcement };
};
