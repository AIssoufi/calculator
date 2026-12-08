import type { UnknownAction } from '@reduxjs/toolkit';

import calculatorReducer, {
  type CalculatorSliceState,
  pressAllClear,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign,
  reuseResult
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
      result: '156',
      isResultRounded: false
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
      result: '150',
      isResultRounded: false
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
      result: '11',
      isResultRounded: false
    });
  });

  it('records a negative or decimal result as the engine writes it', () => {
    const actions = [...type('0.5'), pressOperator(OPERATORS.SUBTRACT), ...type('2')];

    expect(recordAfter(actions)?.result).toBe('-1.5');
  });

  it('records the exact 0.3 of 0.1 × 3, without a full value nor a rounded mark', () => {
    const actions = [...type('0.1'), pressOperator(OPERATORS.MULTIPLY), ...type('3')];
    const reused = [...actions, pressEquals(), pressOperator(OPERATORS.MULTIPLY), ...type('2')];

    expect(recordAfter(actions)).toEqual({
      expression: [
        { type: 'number', value: '0.1' },
        { type: 'operator', operator: '*' },
        { type: 'number', value: '3' }
      ],
      result: '0.3',
      isResultRounded: false
    });
    expect(recordAfter(reused)?.expression[0]).toEqual({ type: 'number', value: '0.3' });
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

  describe('with a number taken from a result (Q59)', () => {
    /** The keys of `1 ÷ 3 =`, whose result the screen rounds to 12 digits. */
    const ONE_THIRD = [...type('1'), pressOperator(OPERATORS.DIVIDE), ...type('3'), pressEquals()];

    /** A third as the screen shows it, with its full value. */
    const THIRD = {
      value: '0.333333333333',
      fullValue: '0.3333333333333333',
      isRounded: true
    };

    it('keeps its full value: 1 ÷ 3 = then × 3 = records 0,333333333333 × 3 = 1', () => {
      const actions = [...ONE_THIRD, pressOperator(OPERATORS.MULTIPLY), ...type('3')];

      expect(recordAfter(actions)).toEqual({
        expression: [
          { type: 'number', ...THIRD },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '1',
        isResultRounded: true
      });
    });

    it('keeps the full value of a result % was applied to', () => {
      const actions = [
        ...ONE_THIRD,
        pressPercent(),
        pressOperator(OPERATORS.MULTIPLY),
        ...type('3')
      ];

      expect(recordAfter(actions)).toEqual({
        expression: [
          { type: 'percent', ...THIRD },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '0.01',
        resultFullValue: '0.009999999999999998',
        isResultRounded: true
      });
    });

    it('keeps the full value of a result whose sign ± flipped', () => {
      const actions = [
        ...ONE_THIRD,
        pressToggleSign(),
        pressOperator(OPERATORS.MULTIPLY),
        ...type('3')
      ];

      expect(recordAfter(actions)).toEqual({
        expression: [
          {
            type: 'number',
            value: '-0.333333333333',
            fullValue: '-0.3333333333333333',
            isRounded: true
          },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '-1',
        isResultRounded: true
      });
    });

    it('keeps the full value of a negative result', () => {
      const actions = [
        ...type('1'),
        pressToggleSign(),
        pressOperator(OPERATORS.DIVIDE),
        ...type('3'),
        pressEquals(),
        pressOperator(OPERATORS.MULTIPLY),
        ...type('3')
      ];

      expect(recordAfter(actions)?.expression[0]).toEqual({
        type: 'number',
        value: '-0.333333333333',
        fullValue: '-0.3333333333333333',
        isRounded: true
      });
      expect(recordAfter(actions)?.result).toBe('-1');
    });

    it('keeps the full values of a repeated =: the result and the operand', () => {
      const thirdOfNine = [
        ...type('1'),
        pressOperator(OPERATORS.DIVIDE),
        ...type('9'),
        pressEquals(),
        pressOperator(OPERATORS.MULTIPLY),
        ...type('3'),
        pressEquals()
      ];
      // 10 % of a rounded third is a rounded operand; 1.1 % alone gives the exact 0.011.
      const percentOperand = [
        ...ONE_THIRD,
        pressOperator(OPERATORS.ADD),
        ...type('10'),
        pressPercent(),
        pressEquals()
      ];

      expect(recordAfter(thirdOfNine)).toEqual({
        expression: [
          { type: 'number', ...THIRD },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '1',
        isResultRounded: true
      });
      expect(recordAfter(percentOperand)?.expression).toEqual([
        {
          type: 'number',
          value: '0.366666666667',
          fullValue: '0.366666666666667',
          isRounded: true
        },
        { type: 'operator', operator: '+' },
        {
          type: 'number',
          value: '0.0333333333333',
          fullValue: '0.03333333333333333',
          isRounded: true
        }
      ]);
    });

    it('keeps the full value of a large result past the safe integers', () => {
      const actions = [
        ...type('123456789'),
        pressOperator(OPERATORS.MULTIPLY),
        ...type('123456789'),
        pressEquals(),
        pressOperator(OPERATORS.DIVIDE),
        ...type('123456789')
      ];

      expect(recordAfter(actions)).toEqual({
        expression: [
          {
            type: 'number',
            value: '1.52415787502e+16',
            fullValue: '15241578750190520',
            isRounded: true
          },
          { type: 'operator', operator: '/' },
          { type: 'number', value: '123456789' }
        ],
        result: '123456789',
        resultFullValue: '123456788.99999999',
        isResultRounded: true
      });
    });

    it('keeps no full value for a typed number, or a result the screen shows in full', () => {
      const actions = [
        ...type('2.50'),
        pressOperator(OPERATORS.ADD),
        ...type('3'),
        pressEquals(),
        pressOperator(OPERATORS.MULTIPLY),
        ...type('2')
      ];

      expect(recordAfter(actions)?.expression).toEqual([
        { type: 'number', value: '5.5' },
        { type: 'operator', operator: '*' },
        { type: 'number', value: '2' }
      ]);
      expect(recordAfter([...type('2.50'), pressOperator(OPERATORS.ADD), ...type('3')])).toEqual({
        expression: [
          { type: 'number', value: '2.50' },
          { type: 'operator', operator: '+' },
          { type: 'number', value: '3' }
        ],
        result: '5.5',
        isResultRounded: false
      });
    });

    it('records the full value and the mark of a reused row: 0,333333333333 × 3 = 1 (#182)', () => {
      const actions = [
        reuseResult({ value: THIRD.value, fullValue: THIRD.fullValue, isRounded: true }),
        pressOperator(OPERATORS.MULTIPLY),
        ...type('3')
      ];

      expect(recordAfter(actions)).toEqual({
        expression: [
          { type: 'number', ...THIRD },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '1',
        isResultRounded: true
      });
    });

    it('marks a reused row the screen shows in full: 100 000 000 × 1 000 = 1e+11 (#182)', () => {
      const actions = [
        reuseResult({ value: '100000000', isRounded: true }),
        pressOperator(OPERATORS.MULTIPLY),
        ...type('1000')
      ];

      expect(recordAfter(actions)).toEqual({
        expression: [
          { type: 'number', value: '100000000', isRounded: true },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '1000' }
        ],
        result: '1e+11',
        isResultRounded: true
      });
    });

    it('keeps no full value for a row kept before #182, reused without its mark', () => {
      const actions = [
        reuseResult({ value: '0.333333333333' }),
        pressOperator(OPERATORS.MULTIPLY),
        ...type('3')
      ];

      expect(recordAfter(actions)).toEqual({
        expression: [
          { type: 'number', value: '0.333333333333' },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '3' }
        ],
        result: '0.999999999999',
        isResultRounded: false
      });
    });
  });
});
