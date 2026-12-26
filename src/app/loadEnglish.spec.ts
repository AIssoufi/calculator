import { APP_TEXTS } from './App/texts';
import { getTexts } from '../features/language/language';
import { loadEnglish } from './loadEnglish';

describe('loadEnglish', () => {
  const { lang } = document.documentElement;
  const { title } = document;

  afterEach(() => {
    document.documentElement.lang = lang;
    document.title = title;
    vi.doUnmock('./english');
    vi.resetModules();
  });

  it('turns the page to English once its texts are loaded', async () => {
    await expect(loadEnglish()).resolves.toBeUndefined();

    expect(getTexts(APP_TEXTS).title).toBe('Calculator');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
  });

  it('leaves the page in French when its texts do not load', async () => {
    document.documentElement.lang = 'fr';
    vi.resetModules();
    vi.doMock('./english', () => {
      throw new Error('Failed to fetch dynamically imported module');
    });
    const { loadEnglish: loadMissingEnglish } = await import('./loadEnglish');

    await expect(loadMissingEnglish()).resolves.toBeUndefined();

    expect(getTexts(APP_TEXTS).title).toBe('Calculatrice');
    expect(document.documentElement).toHaveAttribute('lang', 'fr');
  });
});
