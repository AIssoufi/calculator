import { LINK_PARAMS } from '../constants';

/**
 * Tells whether the address carries a shared calculation, even an unreadable one, which the card
 * of a shared calculation then reads, or refuses with a toast. It is the only part of the share
 * code in the main script that reads the address.
 *
 * @param search - Query of the address, such as `?c=1250x12%25`.
 * @returns Whether it holds the parameter `c`.
 * @example hasSharedLink('?c=1250x12%25') // true
 */
export const hasSharedLink = (search: unknown): boolean =>
  typeof search === 'string' && new URLSearchParams(search).has(LINK_PARAMS.calculation);
