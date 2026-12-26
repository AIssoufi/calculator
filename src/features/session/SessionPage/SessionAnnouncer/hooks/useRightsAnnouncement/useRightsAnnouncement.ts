import { useEffect, useState } from 'react';

import { INITIAL_RIGHTS_MEMORY, REGION_SETTLE_MS } from '../../constants';
import type { Rights } from '../../types';
import { followRights } from '../../utils';

/** What {@link useRightsAnnouncement} gives. */
interface RightsAnnouncement {
  /** What to say of the rights of this browser, empty when there is nothing to say. */
  announcement: string;
  /**
   * Whether the live region may speak: a guest who joins a session they may only watch waits for
   * it to be known, empty, by screen readers.
   */
  isReady: boolean;
}

/**
 * Follows what this browser may do in the session, and gives the sentence that says its changes:
 * that it is read-only as it joins, as the host decides it and once back online, or that the keys
 * work again for a guest who could only watch.
 *
 * @returns The sentence, and whether the live region may speak.
 */
export function useRightsAnnouncement({ isOnline, isReadOnly }: Rights): RightsAnnouncement {
  const [memory, setMemory] = useState(INITIAL_RIGHTS_MEMORY);
  const [isReady, setIsReady] = useState(!isReadOnly);
  const nextMemory = followRights({ memory, isOnline, isReadOnly });

  // Followed during the render, not after it: a result that comes with a change of rights is then
  // said in the same update, after the sentence.
  if (nextMemory !== memory) {
    setMemory(nextMemory);
  }

  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true), REGION_SETTLE_MS);

    return () => clearTimeout(timer);
  }, []);

  return { announcement: nextMemory.announcement, isReady };
}
