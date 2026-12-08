import {
  pressAllClear,
  pressClearEntry,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign
} from './calculatorSlice';
import { ALL_KEY_IDS, OPERATORS } from './constants';
import { getKeyAction, getKeyId, isKeyId } from './keyIds';

describe('getKeyId', () => {
  it.each([
    ['a digit', pressDigit('7'), 'digit-7'],
    ['an operator', pressOperator(OPERATORS.DIVIDE), 'operator-/'],
    ['the decimal point', pressDecimalPoint(), 'decimal-point'],
    ['equals', pressEquals(), 'equals'],
    ['the sign', pressToggleSign(), 'toggle-sign'],
    ['percent', pressPercent(), 'percent'],
    ['C', pressClearEntry(), 'clear'],
    ['AC', pressAllClear(), 'clear']
  ])('gives the key of %s', (_, action, expected) => {
    expect(getKeyId(action)).toBe(expected);
  });

  it('gives no key for an action that presses none', () => {
    expect(getKeyId({ type: 'effects/chooseEffectsSetting', payload: 'soft' })).toBeNull();
    expect(getKeyId({ type: '' })).toBeNull();
  });
});

describe('ALL_KEY_IDS', () => {
  it('names the 19 keys of the keypad once each', () => {
    expect(ALL_KEY_IDS).toHaveLength(19);
    expect(new Set(ALL_KEY_IDS).size).toBe(19);
    expect(ALL_KEY_IDS).toEqual(
      expect.arrayContaining(['digit-0', 'digit-9', 'operator-+', 'operator-/', 'clear'])
    );
  });
});

describe('isKeyId', () => {
  it.each([...ALL_KEY_IDS])('accepts %s', keyId => {
    expect(isKeyId(keyId)).toBe(true);
  });

  it.each([
    ['a number of two digits', 'digit-12'],
    ['an unknown operator', 'operator-x'],
    ['a prefix alone', 'digit-'],
    ['a key in capitals', 'EQUALS'],
    ['an empty text', ''],
    ['a number', 7],
    ['null', null],
    ['undefined', undefined],
    ['an object', { keyId: 'equals' }]
  ])('refuses %s', (_, value) => {
    expect(isKeyId(value)).toBe(false);
  });
});

describe('getKeyAction', () => {
  it.each([
    ['a digit', 'digit-7', pressDigit('7')],
    ['zero', 'digit-0', pressDigit('0')],
    ['an operator', 'operator-/', pressOperator(OPERATORS.DIVIDE)],
    ['the minus operator', 'operator--', pressOperator(OPERATORS.SUBTRACT)],
    ['the decimal point', 'decimal-point', pressDecimalPoint()],
    ['equals', 'equals', pressEquals()],
    ['the sign', 'toggle-sign', pressToggleSign()],
    ['percent', 'percent', pressPercent()]
  ] as const)('gives the action of %s', (_, keyId, expected) => {
    expect(getKeyAction({ keyId, canClearEntry: false })).toEqual(expected);
  });

  it('clears the entry with the clear key while there is one, and everything otherwise', () => {
    expect(getKeyAction({ keyId: 'clear', canClearEntry: true })).toEqual(pressClearEntry());
    expect(getKeyAction({ keyId: 'clear', canClearEntry: false })).toEqual(pressAllClear());
  });

  it('gives back the key of each identifier through getKeyId', () => {
    for (const keyId of ALL_KEY_IDS) {
      expect(getKeyId(getKeyAction({ keyId, canClearEntry: false }))).toBe(keyId);
    }
  });
});
