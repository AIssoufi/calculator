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
import { SESSION_KEY_IDS } from '../session/constants';
import { OPERATORS } from './constants';
import { getKeyAction, getKeyId } from './keyIds';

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
    for (const keyId of SESSION_KEY_IDS) {
      expect(getKeyId(getKeyAction({ keyId, canClearEntry: false }))).toBe(keyId);
    }
  });
});
