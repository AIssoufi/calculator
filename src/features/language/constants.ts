/**
 * Language that a browser asks for when it reads French, whatever the country, as in `fr`, `fr-CA`
 * or the older `fr_FR`. Another code that only starts alike, such as `frr` for North Frisian, is
 * not French.
 */
export const FRENCH_LANGUAGE_PATTERN = /^fr(?![a-z])/i;

/**
 * Host name of the public site, which stays in French for everybody until the whole app speaks
 * English (decision 0031): the acceptance ticket #501 takes this switch away. The previews of the
 * pull requests, on other host names, follow the language of the browser.
 */
export const FRENCH_ONLY_HOSTNAME = 'calculator.issoufi.fr';
