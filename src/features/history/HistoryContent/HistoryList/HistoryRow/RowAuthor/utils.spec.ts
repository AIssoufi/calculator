import { ENGLISH_TRANSLATIONS } from '../../../../../../app/english';
import { setLanguage } from '../../../../../language/language';
import { TEST_AUTHOR } from '../../../../testUtils';
import { getAuthorLabel, getAuthorName } from './utils';

/** Karim, the person of this browser. */
const SELF = { initial: 'K', color: 'peer-2', isSelf: true } as const;

describe('getAuthorName', () => {
  it('gives the first name of another participant while the session lives', () => {
    expect(getAuthorName({ author: TEST_AUTHOR, name: 'Sarah' })).toBe('Sarah');
  });

  it.each([
    ['no first name', undefined],
    ['a forgotten first name', null],
    ['an empty first name', '']
  ])('gives « Participant » and the initial for %s', (_case, name) => {
    expect(getAuthorName({ author: TEST_AUTHOR, name })).toBe('Participant S');
  });

  it('gives « Vous » for the person of this browser, with or without a first name', () => {
    expect(getAuthorName({ author: SELF })).toBe('Vous');
    expect(getAuthorName({ author: SELF, name: 'Karim' })).toBe('Vous');
  });

  it('keeps an initial with an accent or an emoji whole', () => {
    expect(getAuthorName({ author: { ...TEST_AUTHOR, initial: '😀' } })).toBe('Participant 😀');
  });

  it('names the author in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    expect(getAuthorName({ author: SELF })).toBe('You');
    expect(getAuthorName({ author: TEST_AUTHOR })).toBe('Participant S');
    expect(getAuthorName({ author: TEST_AUTHOR, name: 'Sarah' })).toBe('Sarah');
  });
});

describe('getAuthorLabel', () => {
  it('gives the name, then a comma, before the expression', () => {
    expect(getAuthorLabel({ author: TEST_AUTHOR, name: 'Sarah' })).toBe('Sarah, ');
    expect(getAuthorLabel({ author: TEST_AUTHOR })).toBe('Participant S, ');
    expect(getAuthorLabel({ author: SELF })).toBe('Vous, ');
  });

  it('gives « You, » for the person of this browser in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    expect(getAuthorLabel({ author: SELF })).toBe('You, ');
  });
});
