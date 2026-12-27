import type { Language } from './types';

/** The texts of one part of the app in one language, or the way that it writes numbers. */
type Texts = object;

/** The texts of the first script in another language, each found by its French texts. */
export type Translations = ReadonlyMap<Texts, Texts>;

/** What {@link setLanguage} needs. */
export interface SetLanguageParams {
  /** Language that the app speaks from now on. */
  language: Language;
  /** Texts of the first script in that language; none for French, which it holds. */
  translations?: Translations;
}

/** The same texts in every language of the app. */
export type TextsByLanguage<T extends Texts> = Readonly<Record<Language, T>>;

/** The translations of French, which needs none. */
const NO_TRANSLATIONS: Translations = new Map();

let currentLanguage: Language = 'fr';
let currentTranslations = NO_TRANSLATIONS;

/**
 * Sets the language that {@link getTexts} and {@link chooseTexts} give. It redraws nothing: call it
 * before the first render, or redraw the app after it. The Worker never calls it, since its
 * requests share this module: it writes French (decision 0031).
 */
export const setLanguage = ({
  language,
  translations = NO_TRANSLATIONS
}: SetLanguageParams): void => {
  currentLanguage = language;
  currentTranslations = translations;
};

/**
 * Gives texts of the first script in the language of the app. That script holds the French ones
 * only, and the other languages load on demand. Read them where they show, in a render or as a
 * toast is raised, never as a module loads, when the language is not chosen yet.
 *
 * @param french - The texts in French.
 * @returns The same texts in the language of the app; in French when it has no translation of them.
 * @example getTexts(CLIPBOARD_TEXTS).copiedToast // 'Copié', or 'Copied' in English
 */
export const getTexts = <T extends Texts>(french: T): T =>
  (currentTranslations.get(french) as T | undefined) ?? french;

/**
 * Gives texts of a chunk loaded on demand in the language of the app. Such a chunk holds every
 * language, since the budget of the first script does not count it. Read them where they show, as
 * those of {@link getTexts}.
 *
 * @param texts - The same texts in every language.
 * @returns The texts in the language of the app.
 */
export const chooseTexts = <T extends Texts>(texts: TextsByLanguage<T>): T =>
  texts[currentLanguage];
