import type { UnknownAction } from '@reduxjs/toolkit';

import calculatorReducer, {
  type CalculatorSliceState,
  pressAllClear,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign
} from '../../calculator/calculatorSlice';
import { OPERATORS } from '../../calculator/constants';
import { getRecordedCalculation } from './recording';

/** What {@link press} applies. */
interface PressParams {
  /** Actions, in order. */
  actions: UnknownAction[];
  /** State they start from; the initial state by default. */
  from?: CalculatorSliceState;
}

/** Applies actions to the calculator. */
const press = ({ actions, from }: PressParams): CalculatorSliceState =>
  actions.reduce(calculatorReducer, from ?? calculatorReducer(undefined, { type: '@@init' }));

/** Types a number digit by digit, with its decimal point. */
const type = (number: string): UnknownAction[] =>
  [...number].map(character => (character === '.' ? pressDecimalPoint() : pressDigit(character)));

/** Presses `=` after the actions, and gives what it records. */
const recordAfter = (actions: UnknownAction[]) => {
  const before = press({ actions });
  const after = press({ actions: [pressEquals()], from: before });

  return getRecordedCalculation({
    before: before.engine,
    after: after.engine,
    expression: after.expression
  });
};

describe('getRecordedCalculation', () => {
  it('records the terms without = and the result of a calculation', () => {
    const actions = [
      ...type('48'),
      pressOperator(OPERATORS.MULTIPLY),
      ...type('3'),
      pressOperator(OPERATORS.ADD),
      ...type('12')
    ];

    expect(recordAfter(actions)).toEqual({
      expression: [
        { type: 'number', value: '48' },
        { type: 'operator', operator: '*' },
        { type: 'number', value: '3' },
        { type: 'operator', operator: '+' },
        { type: 'number', value: '12' }
      ],
      result: '156'
    });
  });

  it('records a percentage as typed: 1250 × 12 % = 150', () => {
    const actions = [
      ...type('1250'),
      pressOperator(OPERATORS.MULTIPLY),
      ...type('12'),
      pressPercent()
    ];

    expect(recordAfter(actions)).toEqual({
      expression: [
        { type: 'number', value: '1250' },
        { type: 'operator', operator: '*' },
        { type: 'percent', value: '12' }
      ],
      result: '150'
    });
  });

  it('records a repeated =, which applies the operator again: 8 + 3 = 11', () => {
    const actions = [...type('2'), pressOperator(OPERATORS.ADD), ...type('3'), pressEquals()];

    expect(recordAfter([...actions, pressEquals()])).toEqual({
      expression: [
        { type: 'number', value: '8' },
        { type: 'operator', operator: '+' },
        { type: 'number', value: '3' }
      ],
      result: '11'
    });
  });

  it('records a negative or decimal result as the engine writes it', () => {
    const actions = [...type('0.5'), pressOperator(OPERATORS.SUBTRACT), ...type('2')];

    expect(recordAfter(actions)?.result).toBe('-1.5');
  });

  it.each([
    ['5 =, which applies no operator', [...type('5')]],
    ['2 + =, which has no right operand', [...type('2'), pressOperator(OPERATORS.ADD)]],
    ['= alone', []],
    ['= after AC', [...type('7'), pressAllClear()]],
    ['= after ± and % without operator', [...type('50'), pressToggleSign(), pressPercent()]]
  ])('records nothing for %s', (_name, actions) => {
    expect(recordAfter(actions)).toBeNull();
  });

  it('records nothing for an error, such as a division by zero', () => {
    const actions = [...type('1'), pressOperator(OPERATORS.DIVIDE), ...type('0')];

    expect(recordAfter(actions)).toBeNull();
  });

  it('records nothing for an = the engine ignores, during an error', () => {
    const actions = [...type('1'), pressOperator(OPERATORS.DIVIDE), ...type('0'), pressEquals()];

    expect(recordAfter(actions)).toBeNull();
  });
});
