import { getKeyAriaPressed, getKeyClassName } from './utils';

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

describe('getKeyClassName of an inactive key', () => {
  it('shows neither pressed nor armed', () => {
    expect(
      getKeyClassName({ family: 'op', isPressed: true, isArmed: true, isInactive: true })
    ).toBe('e-key e-key--op');
  });
});

describe('getKeyAriaPressed', () => {
  it('presses an armed operator', () => {
    expect(getKeyAriaPressed({ family: 'op', isArmed: true })).toBe(true);
  });

  it('leaves an operator that is not armed unpressed, but still a toggle button', () => {
    expect(getKeyAriaPressed({ family: 'op', isArmed: false })).toBe(false);
    expect(getKeyAriaPressed({ family: 'op' })).toBe(false);
  });

  it.each([undefined, null, 1, 'true', {}])(
    'presses an operator only for true, not for %j',
    isArmed => {
      expect(getKeyAriaPressed({ family: 'op', isArmed })).toBe(false);
    }
  );

  it.each(['digit', 'fn', 'eq', undefined, null, '', 'operator', 12])(
    'gives the %j key no state, even armed',
    family => {
      expect(getKeyAriaPressed({ family, isArmed: true })).toBeUndefined();
    }
  );

  it('gives a key with no parameters no state', () => {
    expect(getKeyAriaPressed()).toBeUndefined();
  });
});
