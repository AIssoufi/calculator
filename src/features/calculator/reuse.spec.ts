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

  describe('with the full value and the mark of the result (#182)', () => {
    /** Times `3 =` after the state, as the keys do. */
    const timesThree = (state: ReturnType<typeof reuseValue>) =>
      evaluate(inputDigit({ state: chooseOperator({ state, operator: '*' }), digit: '3' }));

    it('computes with the full value of a rounded result: 1 ÷ 3 then × 3 gives 1', () => {
      const state = reuseValue({
        value: '0.333333333333',
        fullValue: '0.3333333333333333',
        isRounded: true
      });

      expect(state).toMatchObject({
        entry: '0.333333333333',
        result: 1 / 3,
        isResultRounded: true,
        justEvaluated: true
      });
      expect(getDisplayValue(timesThree(state))).toBe('1');
    });

    it('keeps rounded a result the screen shows in full: × 1000 then shows 1e+11', () => {
      const state = reuseValue({ value: '100000000', isRounded: true });
      const timesThousand = evaluate(
        [...'1000'].reduce(
          (current, digit) => inputDigit({ state: current, digit }),
          chooseOperator({ state, operator: '*' })
        )
      );

      expect(state).toMatchObject({ entry: '100000000', isResultRounded: true });
      expect(getDisplayValue(timesThousand)).toBe('1e+11');
    });

    it('keeps exact a result whose writing reads as rounded', () => {
      const state = reuseValue({ value: '1.23580245789e+16', isRounded: false });

      expect(state).toMatchObject({ result: 12358024578900000, isResultRounded: false });
      expect(getDisplayValue(timesThree(state))).toBe('3.70740737367e+16');
    });

    it('shows a rounded integer in exponent notation, with its full value', () => {
      const state = reuseValue({
        value: '5.3700394091e+15',
        fullValue: '5370039409100289',
        isRounded: true
      });

      expect(state).toMatchObject({
        entry: '5.3700394091e+15',
        result: 5370039409100289,
        isResultRounded: true
      });
    });

    it.each([
      ['not finite', '1e+400'],
      ['written with a comma', '0,3333333333333333'],
      ['shown otherwise by the screen', '0.5'],
      ['a number, not a text', 1 / 3],
      ['null', null]
    ])('computes with the value as it shows when its full value is %s', (_case, fullValue) => {
      // @ts-expect-error -- a full value of another type can still reach the helper at run time
      const state = reuseValue({ value: '0.333333333333', fullValue, isRounded: true });

      expect(state).toMatchObject({ result: 0.333333333333, isResultRounded: true });
    });

    it('leaves the state as it is for a value that is no number, whatever its full value', () => {
      const state = inputDigit({ digit: '7' });

      expect(reuseValue({ state, value: 'Erreur', fullValue: '1', isRounded: true })).toBe(state);
    });

    it('reads the result from its writing without a mark, as a row kept before #182', () => {
      expect(reuseValue({ value: '1.23456789013e+11' }).isResultRounded).toBe(true);
      expect(reuseValue({ value: '1.23456789013e+11', isRounded: false }).isResultRounded).toBe(
        false
      );
    });
  });
});
