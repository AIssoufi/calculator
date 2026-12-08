import { TEST_AUTHOR } from '../testUtils';
import { toHistoryAuthor } from './author';

describe('toHistoryAuthor', () => {
  it('reads an author written by the app', () => {
    expect(toHistoryAuthor({ ...TEST_AUTHOR })).toEqual(TEST_AUTHOR);
  });

  it.each(['ink', 'peer-1', 'peer-2', 'peer-3'])('reads the color %s', color => {
    expect(toHistoryAuthor({ ...TEST_AUTHOR, color })?.color).toBe(color);
  });

  it('reads the person of this browser', () => {
    expect(toHistoryAuthor({ ...TEST_AUTHOR, isSelf: true })?.isSelf).toBe(true);
  });

  it.each(['É', '😀'])('reads the initial %s, outside the basic letters', initial => {
    expect(toHistoryAuthor({ ...TEST_AUTHOR, initial })?.initial).toBe(initial);
  });

  it('leaves out the fields it does not know, a first name included', () => {
    expect(toHistoryAuthor({ ...TEST_AUTHOR, name: 'Sarah', id: 'abc' })).toEqual(TEST_AUTHOR);
  });

  it.each([
    ['a first name instead of an initial', { ...TEST_AUTHOR, initial: 'Sarah' }],
    ['two characters', { ...TEST_AUTHOR, initial: 'SA' }],
    ['an empty initial', { ...TEST_AUTHOR, initial: '' }],
    ['a space', { ...TEST_AUTHOR, initial: ' ' }],
    ['an initial that is not a text', { ...TEST_AUTHOR, initial: 5 }],
    ['no initial', { color: 'peer-1', isSelf: false }],
    ['a color no participant has', { ...TEST_AUTHOR, color: 'peer-4' }],
    ['no color', { initial: 'S', isSelf: false }],
    ['no mark of the person of this browser', { initial: 'S', color: 'peer-1' }],
    ['a mark that is not a boolean', { ...TEST_AUTHOR, isSelf: 'false' }],
    ['null', null],
    ['undefined', undefined],
    ['a text', 'S'],
    ['a number', 1],
    ['an array', ['S', 'peer-1', false]]
  ])('gives null for %s', (_case, value) => {
    expect(toHistoryAuthor(value)).toBeNull();
  });
});
