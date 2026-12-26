import type { AnyAction } from '@reduxjs/toolkit';

import calculatorReducer, {
  applySessionState,
  calculatorSlice,
  isCalculatorAction,
  pressAllClear,
  pressClearEntry,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign,
  reuseResult,
  selectArmedOperator,
  selectCanClearEntry,
  selectDisplayValue,
  selectExpression,
  selectHasError,
  showCalculation
} from './calculatorSlice';
import { copyResult } from './actions';
import { EMPTY_EXPRESSION, ERROR_VALUE, INITIAL_STATE, OPERATORS } from './constants';
import { NUMBER_FORMAT } from './texts';
import { formatTerms } from './expression';

const THOUSANDS_SEPARATOR = NUMBER_FORMAT.thousandsSeparator;

const reduce = (actions: AnyAction[]) => ({
  calculator: actions.reduce(calculatorReducer, calculatorSlice.getInitialState())
});

describe('calculatorSlice', () => {
  it('starts with the initial state of the engine and an empty expression', () => {
    expect(calculatorSlice.getInitialState()).toEqual({
      engine: INITIAL_STATE,
      expression: EMPTY_EXPRESSION
    });
  });

  it.each([
    [[pressDigit('4'), pressDigit('8'), pressOperator(OPERATORS.MULTIPLY)], '48 ×'],
    [
      [
        pressDigit('4'),
        pressDigit('8'),
        pressOperator(OPERATORS.MULTIPLY),
        pressDigit('3'),
        pressOperator(OPERATORS.ADD),
        pressDigit('1'),
        pressDigit('2'),
        pressEquals()
      ],
      '48 × 3 + 12 ='
    ],
    [[pressDigit('5'), pressPercent(), pressOperator(OPERATORS.ADD)], '5 % +'],
    [[pressDigit('5'), pressDecimalPoint(), pressOperator(OPERATORS.ADD)], '5, +'],
    [[pressDigit('2'), pressOperator(OPERATORS.ADD), pressDigit('3'), pressClearEntry()], '2 +'],
    [[pressDigit('2'), pressOperator(OPERATORS.ADD), pressAllClear()], '']
  ])('follows the key presses with the expression (case %#)', (actions, expected) => {
    expect(formatTerms(selectExpression(reduce(actions)).terms)).toBe(expected);
  });

  it.each([
    [
      [
        pressDigit('2'),
        pressOperator(OPERATORS.ADD),
        pressDigit('3'),
        pressOperator(OPERATORS.MULTIPLY),
        pressDigit('4'),
        pressEquals()
      ],
      '20'
    ],
    [[pressDigit('1'), pressDecimalPoint(), pressDigit('5'), pressPercent()], '0.015'],
    [[pressToggleSign(), pressDigit('5')], '-5'],
    [
      [pressDigit('6'), pressOperator(OPERATORS.DIVIDE), pressDigit('0'), pressEquals()],
      ERROR_VALUE
    ],
    [[pressDigit('2'), pressOperator(OPERATORS.ADD), pressDigit('3'), pressClearEntry()], '2'],
    [[pressDigit('2'), pressOperator(OPERATORS.ADD), pressDigit('3'), pressAllClear()], '0']
  ])('hands the key presses to the engine (case %#)', (actions, expected) => {
    expect(selectDisplayValue(reduce(actions))).toBe(expected);
  });

  it.each([
    [[], false],
    [[pressDigit('7')], true],
    [[pressDigit('7'), pressClearEntry()], false]
  ])('selects whether the entry can be cleared (case %#)', (actions, expected) => {
    expect(selectCanClearEntry(reduce(actions))).toBe(expected);
  });

  it.each([
    [[], false],
    [[pressDigit('6'), pressOperator(OPERATORS.DIVIDE), pressDigit('0'), pressEquals()], true],
    [
      [
        pressDigit('6'),
        pressOperator(OPERATORS.DIVIDE),
        pressDigit('0'),
        pressEquals(),
        pressDigit('1')
      ],
      false
    ]
  ])('selects whether the screen shows an error (case %#)', (actions, expected) => {
    expect(selectHasError(reduce(actions))).toBe(expected);
  });

  it.each([
    [[], null],
    [[pressDigit('2'), pressOperator(OPERATORS.ADD)], OPERATORS.ADD],
    // The last operator pressed replaces the pending one, and is the one armed.
    [
      [pressDigit('2'), pressOperator(OPERATORS.ADD), pressOperator(OPERATORS.MULTIPLY)],
      OPERATORS.MULTIPLY
    ],
    [[pressDigit('2'), pressOperator(OPERATORS.ADD), pressDigit('3')], null],
    [[pressDigit('2'), pressOperator(OPERATORS.ADD), pressDigit('3'), pressEquals()], null],
    [
      [pressDigit('2'), pressOperator(OPERATORS.ADD), pressDigit('3'), pressClearEntry()],
      OPERATORS.ADD
    ],
    [[pressDigit('2'), pressOperator(OPERATORS.ADD), pressAllClear()], null],
    [
      [
        pressDigit('6'),
        pressOperator(OPERATORS.DIVIDE),
        pressDigit('0'),
        pressOperator(OPERATORS.ADD)
      ],
      null
    ]
  ])('selects the armed operator (case %#)', (actions, expected) => {
    expect(selectArmedOperator(reduce(actions))).toBe(expected);
  });

  it.each([
    pressDigit('x'),
    // @ts-expect-error -- an action with no digit can still be dispatched at run time
    pressDigit(),
    // @ts-expect-error -- `=` is not an operator: it has its own action, `pressEquals`
    pressOperator('='),
    // @ts-expect-error -- an action with no operator can still be dispatched at run time
    pressOperator()
  ])('ignores the invalid key press %j', action => {
    const state = calculatorSlice.getInitialState();

    expect(calculatorReducer(state, action)).toBe(state);
  });

  it('leaves the whole state as it is for a key the engine ignores', () => {
    const { calculator: state } = reduce([
      pressDigit('6'),
      pressOperator(OPERATORS.DIVIDE),
      pressDigit('0'),
      pressEquals()
    ]);

    expect(calculatorReducer(state, pressOperator(OPERATORS.ADD))).toBe(state);
    expect(calculatorReducer(state, pressToggleSign())).toBe(state);
  });

  it('puts a result of the history back on the screen, with an empty expression', () => {
    const state = reduce([
      pressDigit('5'),
      pressOperator(OPERATORS.ADD),
      reuseResult({ value: '-7.25' })
    ]);

    expect(selectDisplayValue(state)).toBe('-7.25');
    expect(selectExpression(state)).toEqual(EMPTY_EXPRESSION);
    expect(selectArmedOperator(state)).toBeNull();
  });

  it('continues the calculation from a reused result', () => {
    const state = reduce([
      reuseResult({ value: '150' }),
      pressOperator(OPERATORS.MULTIPLY),
      pressDigit('2'),
      pressEquals()
    ]);

    expect(selectDisplayValue(state)).toBe('300');
    expect(formatTerms(selectExpression(state).terms)).toBe('150 × 2 =');
  });

  it('computes with the full value and the mark of a reused result, as keys typed in a row', () => {
    const third = { value: '0.333333333333', fullValue: '0.3333333333333333', isRounded: true };
    const timesThree = reduce([
      reuseResult(third),
      pressOperator(OPERATORS.MULTIPLY),
      pressDigit('3'),
      pressEquals()
    ]);
    const timesThousand = reduce([
      reuseResult({ value: '100000000', isRounded: true }),
      pressOperator(OPERATORS.MULTIPLY),
      ...['1', '0', '0', '0'].map(digit => pressDigit(digit)),
      pressEquals()
    ]);

    expect(selectDisplayValue(timesThree)).toBe('1');
    expect(formatTerms(selectExpression(timesThree).terms)).toBe('0,333333333333 × 3 =');
    expect(selectDisplayValue(timesThousand)).toBe('1e+11');
  });

  it('leaves the whole state as it is for a value that is not a number', () => {
    const { calculator: state } = reduce([pressDigit('7')]);

    expect(calculatorReducer(state, reuseResult({ value: 'Erreur' }))).toBe(state);
  });

  it.each([
    ['no payload', undefined],
    ['a text payload, as before #182', '150'],
    ['an empty object', {}]
  ])('leaves the whole state as it is for %s', (_case, payload) => {
    const { calculator: state } = reduce([pressDigit('7')]);

    // @ts-expect-error -- a payload of another type can still reach the reducer at run time
    expect(calculatorReducer(state, reuseResult(payload))).toBe(state);
  });

  describe('showCalculation', () => {
    /** The state of `1250 × 12 % =`, as the keys give it. */
    const vatState = reduce([
      ...['1', '2', '5', '0'].map(digit => pressDigit(digit)),
      pressOperator(OPERATORS.MULTIPLY),
      pressDigit('1'),
      pressDigit('2'),
      pressPercent(),
      pressEquals()
    ]).calculator;

    it('shows the calculation as after =, over what the screen showed', () => {
      const state = reduce([
        pressDigit('9'),
        pressOperator(OPERATORS.ADD),
        showCalculation(vatState)
      ]);

      expect(state.calculator).toEqual(vatState);
      expect(selectDisplayValue(state)).toBe('150');
      expect(formatTerms(selectExpression(state).terms)).toBe(
        `1${THOUSANDS_SEPARATOR}250 × 12 % =`
      );
    });

    it('continues the calculation from the result shown', () => {
      const state = reduce([
        showCalculation(vatState),
        pressOperator(OPERATORS.ADD),
        pressDigit('5'),
        pressEquals()
      ]);

      expect(selectDisplayValue(state)).toBe('155');
    });

    it.each([
      ['no payload', undefined],
      ['no engine', { expression: EMPTY_EXPRESSION }],
      ['no expression', { engine: INITIAL_STATE }]
    ])('leaves the whole state as it is for %s', (_case, payload) => {
      const { calculator: state } = reduce([pressDigit('7')]);
      const action = { type: showCalculation.type, payload } as ReturnType<typeof showCalculation>;

      expect(calculatorReducer(state, action)).toBe(state);
    });
  });

  describe('applySessionState', () => {
    /** The state of `12 +` with `3` typed, as another participant of a session left it. */
    const sharedState = reduce([
      pressDigit('1'),
      pressDigit('2'),
      pressOperator(OPERATORS.ADD),
      pressDigit('3')
    ]).calculator;

    it('puts the state of the session in place of the one on the screen', () => {
      const state = reduce([pressDigit('9'), pressEquals(), applySessionState(sharedState)]);

      expect(state.calculator).toEqual(sharedState);
      expect(selectDisplayValue(state)).toBe('3');
      expect(formatTerms(selectExpression(state).terms)).toBe('12 +');
    });

    it('lets the next key continue from the state of the session', () => {
      const state = reduce([applySessionState(sharedState), pressEquals()]);

      expect(selectDisplayValue(state)).toBe('15');
    });

    it.each([
      ['no payload', undefined],
      ['no engine', { expression: EMPTY_EXPRESSION }],
      ['no expression', { engine: INITIAL_STATE }],
      ['a value that is not an object', 'state']
    ])('leaves the whole state as it is for %s', (_case, payload) => {
      const { calculator: state } = reduce([pressDigit('7')]);
      const action = { type: applySessionState.type, payload } as ReturnType<
        typeof applySessionState
      >;

      expect(calculatorReducer(state, action)).toBe(state);
    });
  });
});

describe('isCalculatorAction', () => {
  it.each([
    ['a digit', pressDigit('7')],
    ['an operator', pressOperator(OPERATORS.ADD)],
    ['=', pressEquals()],
    ['a reused result', reuseResult({ value: '15' })],
    [
      'a calculation shown',
      showCalculation({ engine: INITIAL_STATE, expression: EMPTY_EXPRESSION })
    ],
    [
      'a state of a shared session',
      applySessionState({ engine: INITIAL_STATE, expression: EMPTY_EXPRESSION })
    ]
  ])('accepts %s', (_name, action) => {
    expect(isCalculatorAction(action)).toBe(true);
  });

  it.each([
    ['an action of another slice', { type: 'history/addHistoryEntry' }],
    ['a type that only starts with the name of the slice', { type: 'calculatorTheme/set' }],
    ['the name of the slice without an action', { type: 'calculator' }],
    ['an empty type', { type: '' }],
    ['the copy of the result, which is not a key press', copyResult()]
  ])('refuses %s', (_name, action) => {
    expect(isCalculatorAction(action)).toBe(false);
  });
});
