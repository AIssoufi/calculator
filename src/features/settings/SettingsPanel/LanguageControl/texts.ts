import type { TextsByLanguage } from '../../../language/language';

/** Texts of the setting of the language, whose segments are written in their own language. */
export interface LanguageControlTexts {
  /** Title of the setting, which names its group of buttons. */
  title: string;
}

/** Texts of the setting « Langue ». */
export const LANGUAGE_CONTROL_TEXTS: TextsByLanguage<LanguageControlTexts> = Object.freeze({
  fr: { title: 'Langue' },
  en: { title: 'Language' }
});
