import type { RightsMemory } from './types';

/** Said to a guest who may only watch, as they join, as the host decides it, or once back online. */
export const READ_ONLY_ANNOUNCEMENT = 'Lecture seule. Les touches sont désactivées.';

/** Said to a guest who could only watch, once they may calculate. */
export const CAN_CALCULATE_ANNOUNCEMENT = 'Vous pouvez calculer. Les touches sont actives.';

/**
 * Time for which the live region stays empty before it says the rights of a guest who joins:
 * screen readers announce what changes in a region they know, not what it holds as it appears.
 */
export const REGION_SETTLE_MS = 150;

/** What the announcer remembers before it knows any rights. */
export const INITIAL_RIGHTS_MEMORY: RightsMemory = Object.freeze({
  wasReadOnly: false,
  announcement: ''
});
