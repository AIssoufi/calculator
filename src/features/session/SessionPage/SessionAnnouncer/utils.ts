import type { RootState } from '../../../../app/types';
import { selectDisplayValue, selectHasError } from '../../../calculator/calculatorSlice';
import { formatFrenchNumber } from '../../../calculator/format';

/**
 * Selects what a shared session announces to screen readers: the result of a calculation once `=`
 * gives it, or the error that the screen shows, as the screen writes them, and nothing while a
 * number is typed, here or by another participant (R16).
 *
 * @param state - Root state of the store.
 * @returns The text of the screen after `=` or during an error, an empty text otherwise.
 * @example
 * selectAnnouncement({ calculator: stateAfter(['digit-2', 'operator-+', 'digit-3', 'equals']) }); // '5'
 * selectAnnouncement({ calculator: stateAfter(['digit-2']) }); // ''
 */
export const selectAnnouncement = (state: Pick<RootState, 'calculator'>): string => {
  const isResultShown = state.calculator.engine.justEvaluated || selectHasError(state);

  return isResultShown ? formatFrenchNumber(selectDisplayValue(state)) : '';
};
