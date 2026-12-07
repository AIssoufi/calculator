import { reuseHistoryEntry } from '../history/actions';
import { addHistoryEntry } from '../history/historySlice';
import { REUSE_TRAIL_DELAY_MS } from './constants';
import type { EffectsStartListening } from './listeners';
import { getEffectsRuntime } from './runtime';
import { playTrail } from './trail';

/**
 * Adds the listeners of the Envol to the store (decision 0019): after `=`, the trail flies from the
 * screen to the new row once the line of `=` has cleared, in `dur-sweep`, by which time the row is
 * on the page (journal J89); after « Réutiliser », it flies from the row to the result once the
 * screen shows the reused number.
 *
 * @param startListening - `startListening` of the listener middleware of the store.
 * @returns A function that removes the listeners.
 */
export const addTrailListeners = (startListening: EffectsStartListening): (() => void) => {
  const removeRecorded = startListening({
    actionCreator: addHistoryEntry,
    effect: async (action, listenerApi) => {
      const sweep = getEffectsRuntime()?.tokens.durations.sweep;

      if (sweep === undefined) {
        return;
      }

      await listenerApi.delay(sweep);
      const runtime = getEffectsRuntime();

      if (runtime) {
        playTrail({ entryId: action.payload.id, direction: 'toHistory', runtime });
      }
    }
  });
  const removeReused = startListening({
    actionCreator: reuseHistoryEntry,
    effect: async (action, listenerApi) => {
      await listenerApi.delay(REUSE_TRAIL_DELAY_MS);
      const runtime = getEffectsRuntime();

      if (runtime) {
        playTrail({ entryId: action.payload.id, direction: 'fromHistory', runtime });
      }
    }
  });

  return () => {
    removeRecorded();
    removeReused();
  };
};
