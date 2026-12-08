import { INITIAL_STATE } from './constants';
import { chooseOperator, evaluate, getDisplayValue, inputDigit } from './engine';
import { reuseValue } from './reuse';

describe('reuseValue', () => {
  it('puts a number back on the screen, as a result the calculation starts from (M4)', () => {
    const state = reuseValue({ value: '150' });

    expect(state).toEqual({ ...INITIAL_STATE, entry: '150', result: 150, justEvaluated: true });
    expect(getDisplayValue(state)).toBe('150');
  });

  it('drops the calculation in progress', () => {
    const pending = chooseOperator({ state: inputDigit({ digit: '5' }), operator: '+' });

    expect(reuseValue({ state: pending, value: '-7.25' })).toEqual({
      ...INITIAL_STATE,
      entry: '-7.25',
      result: -7.25,
      justEvaluated: true
    });
  });

  it('continues from the number with an operator, and starts a new entry with a digit', () => {
    const reused = reuseValue({ value: '150' });
    const continued = evaluate(
      inputDigit({ state: chooseOperator({ state: reused, operator: '*' }), digit: '2' })
    );

    expect(getDisplayValue(continued)).toBe('300');
    expect(getDisplayValue(inputDigit({ state: reused, digit: '4' }))).toBe('4');
  });

  it('repeats no operation with =', () => {
    const reused = reuseValue({ value: '150' });

    expect(getDisplayValue(evaluate(reused))).toBe('150');
  });

  it('keeps a large result written with an exponent', () => {
    expect(reuseValue({ value: '1.52415787502e+16' }).result).toBe(1.52415787502e16);
  });

  it.each([
    '1.23456789013e+11',
    '5.3700394091e+15',
    '-1e+11',
    '1.52415787502e+16',
    '-1.52415787502e+16',
    '1.23456789012e+20'
  ])('keeps the rounded result %j in exponent notation, as rounded', value => {
    const state = reuseValue({ value });

    expect(getDisplayValue(state)).toBe(value);
    expect(state.isResultRounded).toBe(true);
  });

  it('keeps an exact number past 2^53 written with an exponent as exact', () => {
    const state = reuseValue({ value: '1e+21' });
    const divided = evaluate(
      '100000000'
        .split('')
        .reduce(
          (current, digit) => inputDigit({ state: current, digit }),
          chooseOperator({ state, operator: '/' })
        )
    );

    expect(state.isResultRounded).toBe(false);
    expect(getDisplayValue(divided)).toBe('10000000000000');
  });

  it('keeps a rounded number past 2^53 rounded once divided back below it', () => {
    const state = reuseValue({ value: '1.52415787502e+16' });
    const divided = evaluate(
      '1000'
        .split('')
        .reduce(
          (current, digit) => inputDigit({ state: current, digit }),
          chooseOperator({ state, operator: '/' })
        )
    );

    expect(divided.isResultRounded).toBe(true);
    expect(getDisplayValue(divided)).toBe('1.52415787502e+13');
  });

  it.each(['1.2345678901e+20', '-1.5e+18'])(
    'keeps %j, past 2^53 with fewer digits than the screen shows, as exact',
    value => {
      expect(reuseValue({ value }).isResultRounded).toBe(false);
    }
  );

  it('keeps a small number written with a negative exponent as exact', () => {
    expect(reuseValue({ value: '1e-7' })).toMatchObject({ entry: '1e-7', isResultRounded: false });
  });

  it('reuses zero, and shows a negative zero as zero', () => {
    expect(getDisplayValue(reuseValue({ value: '0' }))).toBe('0');
    expect(getDisplayValue(reuseValue({ value: '-0' }))).toBe('0');
  });

  it.each(['', ' ', 'abc', '1,5', '1 250', 'NaN', 'Infinity', '--1', '1e400x', '1e+400'])(
    'leaves the state as it is for %j, which is not a finite number',
    value => {
      const state = inputDigit({ digit: '7' });

      expect(reuseValue({ state, value })).toBe(state);
    }
  );

  it('starts from the initial state without parameters', () => {
    expect(reuseValue()).toBe(INITIAL_STATE);
  });
});
