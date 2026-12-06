import {
  pressAllClear,
  pressClearEntry,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign
} from '../../calculatorSlice';
import { OPERATORS } from '../../constants';
import { getKeyId } from './utils';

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
