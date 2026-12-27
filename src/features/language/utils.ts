import { FRENCH_LANGUAGE_PATTERN, FRENCH_ONLY_HOSTNAME_PATTERN } from './constants';
import type { Language } from './types';

/**
 * Tells whether a value is a language that the app speaks: `fr` or `en`.
 *
 * @param value - Any value, such as one read from storage.
 * @returns Whether it is one of the two languages.
 */
export const isLanguage = (value: unknown): value is Language => value === 'fr' || value === 'en';

/**
 * Tells whether a person can choose the language of the page: everywhere but on the live site,
 * which stays in French until the whole app speaks English.
 *
 * @param hostname - Host name of the page, `location.hostname`.
 * @returns Whether the page follows a choice.
 */
export const canChooseLanguage = (hostname: string): boolean =>
  !FRENCH_ONLY_HOSTNAME_PATTERN.test(hostname);

/** What {@link choosePageLanguage} needs. */
interface ChoosePageLanguageParams {
  /** Host name of the page, `location.hostname`. */
  hostname: string;
  /** Language that the browser prefers, `navigator.language`; a browser may give none. */
  browserLanguage: unknown;
  /** Language chosen at an earlier visit, or `null` to follow the browser. @default null */
  chosenLanguage?: Language | null;
}

/**
 * Chooses the language to open the page in: the one that the person chose at an earlier visit, or
 * that of the browser, English for any language other than French, and French for a browser that
 * gives none. The live site opens in French for everybody, whatever they chose.
 *
 * @returns The language to open the page in.
 * @example choosePageLanguage({ hostname: 'localhost', browserLanguage: 'de-CH' }) // 'en'
 */
export const choosePageLanguage = ({
  hostname,
  browserLanguage,
  chosenLanguage = null
}: ChoosePageLanguageParams): Language => {
  if (!canChooseLanguage(hostname)) {
    return 'fr';
  }

  if (chosenLanguage) {
    return chosenLanguage;
  }

  const hasBrowserLanguage = typeof browserLanguage === 'string' && browserLanguage !== '';

  if (!hasBrowserLanguage) {
    return 'fr';
  }

  return FRENCH_LANGUAGE_PATTERN.test(browserLanguage) ? 'fr' : 'en';
};
