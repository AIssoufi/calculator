import { chooseTexts, getTexts, setLanguage } from './language';

/** Texts of a part of the app, in one language. */
interface TestTexts {
  copied: string;
}

const FRENCH: TestTexts = { copied: 'Copié' };
const ENGLISH: TestTexts = { copied: 'Copied' };
const TRANSLATIONS = new Map([[FRENCH, ENGLISH]]);
const BOTH = { fr: FRENCH, en: ENGLISH };

describe('getTexts', () => {
  it('gives the French texts until a language is set, as in the Worker', () => {
    expect(getTexts(FRENCH)).toBe(FRENCH);
  });

  it('gives the texts of the language that was set', () => {
    setLanguage({ language: 'en', translations: TRANSLATIONS });

    expect(getTexts(FRENCH)).toBe(ENGLISH);
  });

  it('gives the French texts that the language has no translation of', () => {
    const untranslated = { copied: 'Copié' };
    setLanguage({ language: 'en', translations: TRANSLATIONS });

    expect(getTexts(untranslated)).toBe(untranslated);
  });

  it('goes back to French, without the translations of the language before', () => {
    setLanguage({ language: 'en', translations: TRANSLATIONS });
    setLanguage({ language: 'fr' });

    expect(getTexts(FRENCH)).toBe(FRENCH);
  });
});

describe('chooseTexts', () => {
  it('gives the French texts until a language is set', () => {
    expect(chooseTexts(BOTH)).toBe(FRENCH);
  });

  it('gives the texts of the language that was set, even without translations', () => {
    setLanguage({ language: 'en' });

    expect(chooseTexts(BOTH)).toBe(ENGLISH);
  });
});
