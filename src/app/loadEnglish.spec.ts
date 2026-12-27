import { APP_TEXTS } from './App/texts';
import { getTexts } from '../features/language/language';
import { ENGLISH_TRANSLATIONS } from './english';
import { loadEnglish } from './loadEnglish';

describe('loadEnglish', () => {
  afterEach(() => {
    vi.doUnmock('./english');
    vi.resetModules();
  });

  it('gives the English texts, and leaves the page in its language', async () => {
    await expect(loadEnglish()).resolves.toBe(ENGLISH_TRANSLATIONS);

    expect(getTexts(APP_TEXTS).title).toBe('Calculatrice');
  });

  it('gives null when the texts do not load', async () => {
    vi.resetModules();
    vi.doMock('./english', () => {
      throw new Error('Failed to fetch dynamically imported module');
    });
    const { loadEnglish: loadMissingEnglish } = await import('./loadEnglish');

    await expect(loadMissingEnglish()).resolves.toBeNull();
  });
});
