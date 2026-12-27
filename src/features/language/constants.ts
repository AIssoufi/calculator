/**
 * Language that a browser asks for when it reads French, whatever the country, as in `fr`, `fr-CA`
 * or the older `fr_FR`. Another code that only starts alike, such as `frr` for North Frisian, is
 * not French.
 */
export const FRENCH_LANGUAGE_PATTERN = /^fr(?![a-z])/i;

/** Key of the local storage that keeps the language chosen in « Réglages », for the next visit. */
export const LANGUAGE_STORAGE_KEY = 'calculator.language';

/**
 * Texts of the toast once the English texts do not load after the choice of English. The page
 * stays in French, but the person just asked for English, and the file that fails is the one that
 * holds the English texts: these two are in English alone, in the first script (#522).
 */
export const ENGLISH_UNAVAILABLE_TOAST = Object.freeze({
  message: 'English unavailable',
  reload: 'Reload'
});

/**
 * Host names of the live site, `calculator.issoufi.fr` and its technical address on `workers.dev`,
 * which stay in French for everybody until the whole app speaks English (decision 0031): the
 * acceptance ticket #501 takes this switch away. A preview of a pull request, at
 * `<branch>-calculator.<subdomain>.workers.dev`, follows the language of the browser.
 */
export const FRENCH_ONLY_HOSTNAME_PATTERN = /^calculator\./;
