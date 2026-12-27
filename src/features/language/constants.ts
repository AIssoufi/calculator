/**
 * Language that a browser asks for when it reads French, whatever the country, as in `fr`, `fr-CA`
 * or the older `fr_FR`. Another code that only starts alike, such as `frr` for North Frisian, is
 * not French.
 */
export const FRENCH_LANGUAGE_PATTERN = /^fr(?![a-z])/i;

/** Key of the local storage that keeps the language chosen in « Réglages », for the next visit. */
export const LANGUAGE_STORAGE_KEY = 'calculator.language';

/**
 * Host names of the live site, `calculator.issoufi.fr` and its technical address on `workers.dev`,
 * which stay in French for everybody until the whole app speaks English (decision 0031): the
 * acceptance ticket #501 takes this switch away. A preview of a pull request, at
 * `<branch>-calculator.<subdomain>.workers.dev`, follows the language of the browser.
 */
export const FRENCH_ONLY_HOSTNAME_PATTERN = /^calculator\./;
