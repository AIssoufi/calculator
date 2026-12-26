import calculatorReducer, {
  type CalculatorSliceState,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign
} from './calculatorSlice';
import { EMPTY_EXPRESSION, INITIAL_STATE } from './constants';
import { NUMBER_FORMAT } from './texts';
import { evaluate } from './engine';
import { formatTerms } from './expression';
import { replayCalculation, type ReplayedTerm } from './replay';
import type { Operator } from './types';

const THOUSANDS_SEPARATOR = NUMBER_FORMAT.thousandsSeparator;

/** A number term. */
const number = (value: string): ReplayedTerm => ({ type: 'number', value });

/** A number `%` was applied to. */
const percent = (value: string): ReplayedTerm => ({ type: 'percent', value });

/** An operator term. */
const operator = (symbol: Operator): ReplayedTerm => ({ type: 'operator', operator: symbol });

/** The terms of `1250 × 12 %`, the calculation of the Share mockup. */
const VAT_TERMS = [number('1250'), operator('*'), percent('12')];

/** Gives the state of the slice once the actions are applied, as the keys of the calculator do. */
const pressKeys = (actions: Parameters<typeof calculatorReducer>[1][]): CalculatorSliceState =>
  actions.reduce(calculatorReducer, calculatorReducer(undefined, { type: 'init' }));

describe('replayCalculation', () => {
  it('computes the result of the calculation and ends its expression with =', () => {
    const replayed = replayCalculation(VAT_TERMS);

    expect(replayed?.result).toBe('150');
    expect(formatTerms(replayed?.expression.terms)).toBe(`1${THOUSANDS_SEPARATOR}250 × 12 % =`);
    expect(replayed?.engine).toMatchObject({ entry: '150', justEvaluated: true, hasError: false });
  });

  it('gives the state the keys of the calculator give', () => {
    const typed = pressKeys([
      ...['1', '2', '5', '0'].map(digit => pressDigit(digit)),
      pressOperator('*'),
      pressDigit('1'),
      pressDigit('2'),
      pressPercent(),
      pressEquals()
    ]);

    expect(replayCalculation(VAT_TERMS)).toMatchObject({ ...typed, result: '150' });
  });

  it('computes from left to right, as the engine does', () => {
    const terms = [number('48'), operator('*'), number('3'), operator('+'), number('12')];

    expect(replayCalculation(terms)?.result).toBe('156');
  });

  it('takes a share of the total for a percent after + or −', () => {
    const terms = [number('200'), operator('+'), percent('10')];

    expect(replayCalculation(terms)?.result).toBe('220');
  });

  it('types negative numbers, a number ending with its point and a percent first', () => {
    expect(replayCalculation([number('-5'), operator('-'), number('-2')])?.result).toBe('-3');
    expect(replayCalculation([number('5'), operator('+'), number('0.')])?.result).toBe('5');
    expect(replayCalculation([percent('50'), operator('*'), number('4')])?.result).toBe('2');
  });

  it('types a negative zero, as ± on an empty entry gives', () => {
    const typed = pressKeys([
      pressToggleSign(),
      pressOperator('+'),
      pressDigit('5'),
      pressEquals()
    ]);
    const replayed = replayCalculation([number('-0'), operator('+'), number('5')]);

    expect(replayed).toMatchObject({ ...typed, result: '5' });
  });

  it('types a result longer than an entry, and one in exponent notation', () => {
    const terms = [number('1250000000'), operator('+'), number('1')];

    expect(replayCalculation(terms)?.result).toBe('1250000001');
    expect(replayCalculation([number('1.5e+16'), operator('*'), number('2')])?.result).toBe(
      '3e+16'
    );
    expect(replayCalculation([number('1e-7'), operator('*'), number('2')])?.result).toBe('2e-7');
  });

  it('computes from a rounded number that has no full value, as a row kept before #149', () => {
    const terms = [number('0.333333333333'), operator('*'), number('3')];

    expect(replayCalculation(terms)?.result).toBe('0.999999999999');
  });

  it('computes with the full value of a number taken from a result, as the keys did', () => {
    const third: ReplayedTerm = {
      type: 'number',
      value: '0.333333333333',
      fullValue: '0.3333333333333333',
      isRounded: true
    };
    const replayed = replayCalculation([third, operator('*'), number('3')]);

    expect(replayed?.result).toBe('1');
    expect(formatTerms(replayed?.expression.terms)).toBe('0,333333333333 × 3 =');
    expect({ engine: replayed?.engine, expression: replayed?.expression }).toEqual(
      pressKeys([
        pressDigit('1'),
        pressOperator('/'),
        pressDigit('3'),
        pressEquals(),
        pressOperator('*'),
        pressDigit('3'),
        pressEquals()
      ])
    );
  });

  it('keeps a rounded integer taken from a result rounded, as the keys did', () => {
    const rounded: ReplayedTerm = {
      type: 'number',
      value: '5.3700394091e+15',
      fullValue: '5370039409100289',
      isRounded: true
    };
    const replayed = replayCalculation([rounded, operator('+'), number('1')]);

    expect(replayed?.result).toBe('5.3700394091e+15');
    expect(replayed?.engine).toMatchObject({ result: 5370039409100290, isResultRounded: true });
  });

  it.each([
    ['1.23456789013e+11', '123456789012.5', '2', '246913578025'],
    ['12345678.9', '12345678.9000001', '10000000', '123456789000001']
  ])(
    'computes with the exact full value %j (%s), as the keys did',
    (value, fullValue, factor, result) => {
      const exact: ReplayedTerm = { type: 'number', value, fullValue };

      expect(replayCalculation([exact, operator('*'), number(factor)])?.result).toBe(result);
    }
  );

  it('keeps an exact number past 2^53 written in exponent notation exact', () => {
    const replayed = replayCalculation([number('1e+21'), operator('/'), number('100000000')]);

    expect(replayed?.result).toBe('10000000000000');
  });

  it('keeps a number written in exponent notation without a full value rounded by its mark', () => {
    const rounded: ReplayedTerm = { type: 'number', value: '1.23456789013e+11', isRounded: true };
    const replayed = replayCalculation([rounded, operator('*'), number('1')]);

    expect(replayed?.result).toBe('1.23456789013e+11');
  });

  it('computes with a number without its mark as exact, whatever its writing (#182)', () => {
    const exponent = replayCalculation([number('1.23456789013e+11'), operator('*'), number('1')]);
    const sixteenDigits = replayCalculation([
      number('1234567890123456'),
      operator('+'),
      number('1')
    ]);

    expect(exponent?.result).toBe('123456789013');
    expect(sixteenDigits?.result).toBe('1234567890123457');
    expect(sixteenDigits?.engine).toMatchObject({ isResultRounded: false });
  });

  it('keeps rounded, by its mark, an integer the screen shows in full, as the keys did', () => {
    const rounded: ReplayedTerm = { type: 'number', value: '100000000', isRounded: true };
    const replayed = replayCalculation([rounded, operator('*'), number('1000')]);

    expect(replayed?.result).toBe('1e+11');
    expect(replayed?.expression.terms[0]).toEqual(rounded);
  });

  it('computes an exact integer product without its float noise', () => {
    const replayed = replayCalculation([number('1234567.1'), operator('*'), number('100000')]);

    expect(replayed?.result).toBe('123456710000');
  });

  it('computes a percent with the full value of the number it was applied to', () => {
    const third: ReplayedTerm = {
      type: 'percent',
      value: '0.333333333333',
      fullValue: '0.3333333333333333',
      isRounded: true
    };
    const replayed = replayCalculation([third, operator('*'), number('3')]);

    expect(replayed?.result).toBe('0.01');
    expect(replayed?.expression.terms[0]).toEqual(third);
  });

  it.each([
    ['text', 'abc'],
    ['an empty number', ''],
    ['an infinite number', '1e999'],
    ['a number with a comma', '0,3333333333333333']
  ])('gives null for a full value that is %s', (_case, fullValue) => {
    const third: ReplayedTerm = { type: 'number', value: '0.333333333333', fullValue };

    expect(replayCalculation([third, operator('*'), number('3')])).toBeNull();
  });

  it('leaves the engine ready to repeat the last operation with =', () => {
    const replayed = replayCalculation(VAT_TERMS);

    expect(evaluate(replayed?.engine).entry).toBe('18');
  });

  it('ends in an error, with no result, for a division by zero', () => {
    const replayed = replayCalculation([number('1'), operator('/'), number('0')]);

    expect(replayed?.engine.hasError).toBe(true);
    expect(replayed?.result).toBe('');
  });

  it('gives the empty calculator for no term', () => {
    expect(replayCalculation([])).toEqual({
      engine: INITIAL_STATE,
      expression: EMPTY_EXPRESSION,
      typed: INITIAL_STATE,
      result: ''
    });
    expect(replayCalculation()).toEqual(replayCalculation([]));
  });

  it.each([
    ['text', 'abc'],
    ['an empty number', ''],
    ['an infinite number', '1e999'],
    ['a number with a comma', '1,5'],
    ['a number with spaces', '1 250']
  ])('gives null for %s', (_case, value) => {
    expect(replayCalculation([number(value), operator('+'), number('1')])).toBeNull();
    expect(replayCalculation([number('1'), operator('+'), percent(value)])).toBeNull();
  });
});
