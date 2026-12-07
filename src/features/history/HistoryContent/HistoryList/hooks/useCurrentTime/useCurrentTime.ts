import { useEffect, useState } from 'react';

import { getTimeToNextDay } from '../../../../utils/days';

/**
 * Gives the current time, read when the component mounts and again at each midnight, so that the
 * headings of the days, such as « Aujourd'hui », change with the day while the history stays open.
 *
 * @returns The time, in milliseconds since the epoch.
 * @example const now = useCurrentTime(); groupEntries({ entries, now })
 */
export const useCurrentTime = (): number => {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), getTimeToNextDay(now));

    return () => clearTimeout(timer);
  }, [now]);

  return now;
};
