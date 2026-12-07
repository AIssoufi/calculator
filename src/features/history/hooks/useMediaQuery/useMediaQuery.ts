import { useCallback, useSyncExternalStore } from 'react';

/**
 * Tells whether a media query matches, and renders again when it starts or stops matching, such as
 * when the window crosses `bp-wide`. Without `matchMedia`, as in jsdom, it never matches.
 *
 * @param query - Media query, such as `(width > 960px)`.
 * @returns Whether the query matches now.
 * @example const isWide = useMediaQuery(WIDE_LAYOUT_QUERY);
 */
export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window.matchMedia !== 'function') {
        return () => undefined;
      }

      const mediaQueryList = window.matchMedia(query);

      mediaQueryList.addEventListener('change', onChange);

      return () => mediaQueryList.removeEventListener('change', onChange);
    },
    [query]
  );
  const getSnapshot = () =>
    typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

  return useSyncExternalStore(subscribe, getSnapshot);
};
