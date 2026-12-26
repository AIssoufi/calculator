import { FRENCH_LANGUAGE_PATTERN, FRENCH_ONLY_HOSTNAME } from './constants';
import type { Language } from './types';

/** What {@link choosePageLanguage} needs. */
interface ChoosePageLanguageParams {
  /** Host name of the page, `location.hostname`. */
  hostname: string;
  /** Language that the browser prefers, `navigator.language`; a browser may give none. */
  browserLanguage: unknown;
}

/**
 * Chooses the language of the page: English for a browser in any language other than French, and
 * French otherwise, for a browser that gives no language, and for everybody on the public site.
 *
 * @returns The language to open the page in.
 * @example choosePageLanguage({ hostname: 'localhost', browserLanguage: 'de-CH' }) // 'en'
 */
export const choosePageLanguage = ({
  hostname,
  browserLanguage
}: ChoosePageLanguageParams): Language => {
  const hasBrowserLanguage = typeof browserLanguage === 'string' && browserLanguage !== '';

  if (!hasBrowserLanguage || hostname === FRENCH_ONLY_HOSTNAME) {
    return 'fr';
  }

  return FRENCH_LANGUAGE_PATTERN.test(browserLanguage) ? 'fr' : 'en';
};
