import { CALCULATOR_TEXTS, NUMBER_FORMAT } from '../features/calculator/texts';
import { chooseTexts, getTexts } from '../features/language/language';
import { languageShown } from '../features/language/languageSlice';
import { ENGLISH_TRANSLATIONS } from './english';
import { speak } from './speak';

/** Texts of a chunk loaded on demand, which holds both languages. */
const CHUNK_TEXTS = { fr: { word: 'un' }, en: { word: 'one' } };

describe('speak', () => {
  const { lang } = document.documentElement;
  const { title } = document;

  beforeEach(() => {
    document.documentElement.lang = 'fr';
    document.title = 'Calculatrice';
  });

  afterEach(() => {
    document.documentElement.lang = lang;
    document.title = title;
  });

  it('turns the texts, the numbers, the language and the title of the page to English', () => {
    const dispatch = vi.fn();

    speak({ language: 'en', translations: ENGLISH_TRANSLATIONS, dispatch });

    expect(getTexts(CALCULATOR_TEXTS).keyNames.equals).toBe('Equals');
    expect(getTexts(NUMBER_FORMAT).decimalMark).toBe('.');
    expect(chooseTexts(CHUNK_TEXTS).word).toBe('one');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.title).toBe('Calculator');
    expect(dispatch).toHaveBeenCalledExactlyOnceWith(languageShown('en'));
  });

  it('turns all of them back to French, which needs no translations', () => {
    const dispatch = vi.fn();

    speak({ language: 'en', translations: ENGLISH_TRANSLATIONS, dispatch });
    speak({ language: 'fr', dispatch });

    expect(getTexts(CALCULATOR_TEXTS).keyNames.equals).toBe('Égal');
    expect(getTexts(NUMBER_FORMAT).decimalMark).toBe(',');
    expect(chooseTexts(CHUNK_TEXTS).word).toBe('un');
    expect(document.documentElement).toHaveAttribute('lang', 'fr');
    expect(document.title).toBe('Calculatrice');
    expect(dispatch).toHaveBeenLastCalledWith(languageShown('fr'));
  });

  it('tells the store once the texts are set, so that the app draws the new ones', () => {
    const words: string[] = [];

    speak({
      language: 'en',
      translations: ENGLISH_TRANSLATIONS,
      dispatch: action => {
        words.push(chooseTexts(CHUNK_TEXTS).word, document.title);

        return action;
      }
    });

    expect(words).toEqual(['one', 'Calculator']);
  });
});
