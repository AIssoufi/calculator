import { vi } from 'vitest';

/**
 * Makes `matchMedia` match the queries given, and no other, such as that of a wide window without
 * that of reduced motion.
 *
 * @param matchingQueries - The media queries that match, written as the code asks for them.
 */
export const stubMediaQueries = (matchingQueries: readonly string[]) => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matchingQueries.includes(query),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined
  }));
};
