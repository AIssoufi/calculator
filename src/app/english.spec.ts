import { CALCULATOR_TEXTS, NUMBER_FORMAT } from '../features/calculator/texts';
import { chooseTexts, getTexts } from '../features/language/language';
import { ENGLISH_TRANSLATIONS, speakEnglish } from './english';

/** The French texts of every feature, found by their file, so that a new one is never forgotten. */
const TEXT_MODULES = import.meta.glob<Record<string, object>>('../**/texts.ts', { eager: true });

/** Letters and punctuation that only the French texts use. */
const FRENCH_CHARACTERS_PATTERN = /[àâçéèêëîïôùûœ«»\u00A0\u202F]/i;

/** Texts that both languages write alike. */
const SHARED_TEXTS = ['Plus'];

/** Tells whether texts hold their languages side by side, as those of a chunk do. */
const hasEveryLanguage = (texts: object) => 'fr' in texts && 'en' in texts;

const frenchTexts = Object.entries(TEXT_MODULES).flatMap(([path, module]) =>
  Object.entries(module)
    .filter(([, texts]) => !hasEveryLanguage(texts))
    .map(([name, texts]) => ({ name: `${path} ${name}`, texts }))
);

/** Lists the texts of an object by their path, as `keyNames.divide`, those nested included. */
const listTexts = (texts: object, prefix = ''): [string, unknown][] =>
  Object.entries(texts).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? listTexts(value as object, `${prefix}${key}.`)
      : [[`${prefix}${key}`, value] as [string, unknown]]
  );

describe('ENGLISH_TRANSLATIONS', () => {
  it('translates every text of the first script, and nothing else', () => {
    expect(frenchTexts.length).toBeGreaterThan(0);
    expect(new Set(ENGLISH_TRANSLATIONS.keys())).toEqual(
      new Set(frenchTexts.map(({ texts }) => texts))
    );
  });

  it.each(frenchTexts)('writes each text of $name in English', ({ texts }) => {
    const french = listTexts(texts);
    const english = listTexts(ENGLISH_TRANSLATIONS.get(texts) ?? {});

    expect(english.map(([key]) => key)).toEqual(french.map(([key]) => key));

    english.forEach(([key, text], index) => {
      const frenchText = french[index]?.[1];

      expect(text, key).toEqual(expect.any(String));
      expect(text, key).not.toBe('');
      expect(text, key).not.toMatch(FRENCH_CHARACTERS_PATTERN);

      if (!SHARED_TEXTS.includes(text as string)) {
        expect(text, key).not.toBe(frenchText);
      }
    });
  });
});

describe('speakEnglish', () => {
  const { lang } = document.documentElement;
  const { title } = document;

  afterEach(() => {
    document.documentElement.lang = lang;
    document.title = title;
  });

  it('declares the page in English and names its tab', () => {
    document.documentElement.lang = 'fr';
    document.title = 'Calculatrice';

    speakEnglish();

    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.title).toBe('Calculator');
  });

  it('turns the texts and the numbers of the app to English', () => {
    speakEnglish();

    expect(getTexts(CALCULATOR_TEXTS).keyNames.equals).toBe('Equals');
    expect(getTexts(NUMBER_FORMAT).decimalMark).toBe('.');
    expect(chooseTexts({ fr: { word: 'un' }, en: { word: 'one' } }).word).toBe('one');
  });
});
