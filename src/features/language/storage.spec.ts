import { createMemoryStorage } from '../history/testUtils';
import { readChosenLanguage, writeChosenLanguage } from './storage';

/** A storage that the browser refuses, as with the storage of sites blocked. */
const refusedStorage = {
  getItem: () => {
    throw new DOMException('Blocked', 'SecurityError');
  },
  setItem: () => {
    throw new DOMException('Full', 'QuotaExceededError');
  }
};

describe('readChosenLanguage', () => {
  it.each(['fr', 'en'] as const)('reads the choice %j', language => {
    expect(readChosenLanguage(createMemoryStorage({ 'calculator.language': language }))).toBe(
      language
    );
  });

  it('gives no choice before the first one', () => {
    expect(readChosenLanguage(createMemoryStorage())).toBeNull();
  });

  it.each(['', 'EN', ' en', 'en-US', 'de', 'null', '{"language":"en"}', 'toString'])(
    'gives no choice for the unreadable value %j',
    value => {
      expect(readChosenLanguage(createMemoryStorage({ 'calculator.language': value }))).toBeNull();
    }
  );

  it('gives no choice without a storage, or with one the browser refuses', () => {
    expect(readChosenLanguage(null)).toBeNull();
    expect(readChosenLanguage(refusedStorage)).toBeNull();
  });
});

describe('writeChosenLanguage', () => {
  it('keeps the last choice', () => {
    const storage = createMemoryStorage();

    writeChosenLanguage({ storage, language: 'en' });
    expect(readChosenLanguage(storage)).toBe('en');

    writeChosenLanguage({ storage, language: 'fr' });
    expect(readChosenLanguage(storage)).toBe('fr');
  });

  it('never throws without a storage, or with one the browser refuses', () => {
    expect(() => writeChosenLanguage({ storage: null, language: 'en' })).not.toThrow();
    expect(() => writeChosenLanguage({ storage: refusedStorage, language: 'en' })).not.toThrow();
  });
});
