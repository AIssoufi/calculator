import type { Translations } from '../features/language/language';

/**
 * Loads the English texts of the first script, a chunk of its own that a page in French does not
 * run (decision 0031). It never throws: a page whose texts do not load stays in its language, and
 * the calculator works.
 *
 * @returns The English texts, or `null` when they do not load.
 */
export const loadEnglish = (): Promise<Translations | null> =>
  import('./english').then(
    ({ ENGLISH_TRANSLATIONS }) => ENGLISH_TRANSLATIONS,
    () => null
  );
