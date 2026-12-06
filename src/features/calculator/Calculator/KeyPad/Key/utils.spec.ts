import { getKeyClassName } from './utils';

describe('getKeyClassName', () => {
  it.each([
    ['digit', 'e-key e-key--digit'],
    ['fn', 'e-key e-key--fn'],
    ['op', 'e-key e-key--op'],
    ['eq', 'e-key e-key--eq']
  ])('gives a %s key its family', (family, expected) => {
    expect(getKeyClassName({ family })).toBe(expected);
  });

  it.each([undefined, null, '', 'operator', 12])(
    'gives the family of a digit for the unknown family %j',
    family => {
      expect(getKeyClassName({ family })).toBe('e-key e-key--digit');
    }
  );

  it('gives a key with no parameters the classes of a digit', () => {
    expect(getKeyClassName()).toBe('e-key e-key--digit');
  });

  it('adds the width, then the pressed and armed states', () => {
    expect(getKeyClassName({ family: 'op', isWide: true, isPressed: true, isArmed: true })).toBe(
      'e-key e-key--op e-key--wide is-pressed is-armed'
    );
  });

  it.each(['digit', 'fn', 'eq'])('never shows a %s key armed, only an operator', family => {
    expect(getKeyClassName({ family, isArmed: true })).toBe(`e-key e-key--${family}`);
  });
});
