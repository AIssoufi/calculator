import { ENGLISH_TRANSLATIONS } from '../../app/english';
import { setLanguage } from '../language/language';
import { EMPTY_EXPRESSION, INITIAL_STATE, OPERATORS } from './constants';
import {
  applyPercent,
  chooseOperator,
  clearAll,
  clearEntry,
  evaluate,
  getDisplayValue,
  inputDecimalPoint,
  inputDigit,
  toggleSign
} from './engine';
import { followKey, formatTerms, getExpressionText, isExpressionComplete } from './expression';
import { formatDisplayNumber } from './format';
import type { CalculatorState, Expression, ExpressionKey, Operator } from './types';

/** Narrow no-break space U+202F, between the thousands. */
const NNBSP = '\u202F';

/** Minus sign U+2212. */
const MINUS = '\u2212';

/** A key press: what the engine does with it, and the key the expression follows. */
interface Press {
  apply: (state: CalculatorState) => CalculatorState;
  key: ExpressionKey;
}

/** State of the engine and expression after a sequence of key presses. */
interface Run {
  engine: CalculatorState;
  expression: Expression;
}

const DIGIT_KEY: ExpressionKey = { type: 'digit' };

/**
 * Reads a sequence of keys, one character each: digits, `.`, the four operators, `=`, `%`, `n`
 * for `±`, `C` and `A` for `AC`. Spaces are ignored.
 */
const readPress = (character: string): Press => {
  if (/^[0-9]$/.test(character)) {
    return { apply: state => inputDigit({ state, digit: character }), key: DIGIT_KEY };
  }

  const operator = Object.values(OPERATORS).find(symbol => symbol === character);

  if (operator !== undefined) {
    return {
      apply: state => chooseOperator({ state, operator }),
      key: { type: 'operator', operator }
    };
  }

  const presses: Record<string, Press> = {
    '.': { apply: inputDecimalPoint, key: DIGIT_KEY },
    '=': { apply: evaluate, key: { type: 'equals' } },
    '%': { apply: applyPercent, key: { type: 'percent' } },
    n: { apply: toggleSign, key: { type: 'toggleSign' } },
    C: { apply: clearEntry, key: { type: 'clearEntry' } },
    A: { apply: clearAll, key: { type: 'clearAll' } }
  };

  return presses[character];
};

/** Presses a sequence of keys on the engine, and follows each one with the expression. */
const run = (keys: string): Run =>
  [...keys.replace(/ /g, '')].map(readPress).reduce<Run>(
    ({ engine, expression }, { apply, key }) => {
      const next = apply(engine);
      return {
        engine: next,
        expression: followKey({ expression, key, before: engine, after: next })
      };
    },
    { engine: INITIAL_STATE, expression: EMPTY_EXPRESSION }
  );

/** Gives what the screen shows after a sequence of keys: the expression and the result. */
const show = (keys: string) => {
  const { engine, expression } = run(keys);
  return { ...getExpressionText(expression), result: formatDisplayNumber(getDisplayValue(engine)) };
};

describe('followKey', () => {
  it.each([
    ['', '', '', '0'],
    ['48', '', '', '48'],
    ['48 *', '48', '×', '48'],
    ['48 * 3', '48', '×', '3'],
    ['48 * 3 +', '48 × 3', '+', '144'],
    ['48 * 3 + 12', '48 × 3', '+', '12'],
    ['2 + -', '2', MINUS, '2'],
    ['*', '0', '×', '0'],
    ['n 5 +', `${MINUS}5`, '+', `${MINUS}5`],
    ['. 5 +', '0,5', '+', '0,5'],
    ['2 + 3 C', '2', '+', '2'],
    ['50 % +', '50 %', '+', '0,5'],
    ['12 % % +', '0,12 %', '+', '0,0012'],
    ['1250 * 12 %', `1${NNBSP}250`, '×', '0,12']
  ])(
    'shows %j as the expression %j with the pending operator %j',
    (keys, settled, pending, result) => {
      expect(show(keys)).toEqual({ settled, pendingOperator: pending, isComplete: false, result });
    }
  );

  it.each([
    ['1250 * 12 % =', '1,250 × 12% =', '150'],
    ['1250.5 * 2 =', '1,250.5 × 2 =', '2,501'],
    ['6 / 0 =', '6 ÷ 0 =', 'Error']
  ])('completes %j as %j in English', (keys, settled, result) => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    expect(show(keys)).toEqual({ settled, pendingOperator: '', isComplete: true, result });
  });

  it.each([
    ['48 * 3 + 12 =', '48 × 3 + 12 =', '156'],
    ['1250 * 12 % =', `1${NNBSP}250 × 12 % =`, '150'],
    ['200 + 10 % =', '200 + 10 % =', '220'],
    ['2 + 3 =', '2 + 3 =', '5'],
    ['2 + 3 = =', '5 + 3 =', '8'],
    ['2 + 3 = = =', '8 + 3 =', '11'],
    ['2 + =', '2 + =', '2'],
    ['2 + 3 C 4 =', '2 + 4 =', '6'],
    ['2 + 3 = * 2 =', '5 × 2 =', '10'],
    ['2 + 3 = n =', `${MINUS}5 + 3 =`, `${MINUS}2`],
    ['2 + 3 = % =', '0,05 + 3 =', '3,05'],
    ['1250 * 12 % n =', `1${NNBSP}250 × ${MINUS}0,12 =`, `${MINUS}150`],
    ['1250 * 12 % 3 =', `1${NNBSP}250 × 3 =`, `3${NNBSP}750`],
    ['6 / 0 =', '6 ÷ 0 =', 'Erreur'],
    ['6 / 0 +', '6 ÷ 0 =', 'Erreur'],
    ['6 / 0 = +', '6 ÷ 0 =', 'Erreur'],
    ['6 / 0 = n', '6 ÷ 0 =', 'Erreur'],
    [
      '99999999 * 99999999 =',
      `99${NNBSP}999${NNBSP}999 × 99${NNBSP}999${NNBSP}999 =`,
      '9,9999998e+15'
    ]
  ])('completes %j as %j', (keys, settled, result) => {
    expect(show(keys)).toEqual({ settled, pendingOperator: '', isComplete: true, result });
  });

  it.each([
    ['5 =', '5'],
    ['50 % =', '0,5'],
    ['2 + 3 = n', `${MINUS}5`],
    ['2 + 3 = %', '0,05'],
    ['2 + 3 = C', '0'],
    ['2 + 3 = 4', '4'],
    ['2 + 3 = .', '0,'],
    ['6 / 0 = 7', '7'],
    ['6 / 0 = C', '0'],
    ['2 + 3 A', '0'],
    ['1234567891', `123${NNBSP}456${NNBSP}789`]
  ])('shows no expression after %j', (keys, result) => {
    expect(show(keys)).toEqual({ settled: '', pendingOperator: '', isComplete: false, result });
  });

  it('keeps a rounded integer result in exponent notation, with full value and mark', () => {
    const rounded = {
      type: 'number',
      value: '5.3700394091e+15',
      fullValue: '5370039409100289',
      isRounded: true
    };

    expect(run('9539234.09 * 562942408 = +').expression.terms[0]).toEqual(rounded);
    expect(show('9539234.09 * 562942408 = +').settled).toBe('5,3700394091e+15');
    expect(run('562942408 + 953923409 % = =').expression.terms[2]).toEqual(rounded);
  });

  it('marks a rounded result the screen shows in full, which has no full value (#182)', () => {
    expect(run('1 / 3 * 300000000 = *').expression.terms[0]).toEqual({
      type: 'number',
      value: '100000000',
      isRounded: true
    });
  });

  it('marks a rounded running total, a rounded percent and a rounded repeated operand', () => {
    const third = { value: '0.333333333333', fullValue: '0.3333333333333333', isRounded: true };

    expect(run('1 / 3 = + 1 * ').expression.terms[0]).toEqual({ type: 'number', ...third });
    expect(run('1 / 3 = % +').expression.terms[0]).toEqual({ type: 'percent', ...third });
    expect(run('1 / 3 = * 3 =').expression.terms[0]).toEqual({ type: 'number', ...third });
  });

  it('shows an exact integer product in full, with no full value nor mark', () => {
    expect(run('1234567.1 * 100000 = +').expression.terms[0]).toEqual({
      type: 'number',
      value: '123456710000'
    });
  });

  describe('a share of a total too large for it', () => {
    // About 9.99999966e305: `=` pressed 33 times in all, the sequence of the bug report.
    const hugeTotal = `999999999 * 999999999 ${'='.repeat(33)}`;
    const huge = '9,99999966e+305';
    const nines = `999${NNBSP}999${NNBSP}999`;

    it.each([
      [`${hugeTotal} + 999999999 %`, `${huge} + ${nines} % =`],
      [`${hugeTotal} - 999999999 %`, `${huge} ${MINUS} ${nines} % =`],
      [`${hugeTotal} + 999999999 % %`, `${huge} + ${nines} % =`],
      [`${hugeTotal} + 999999999 % +`, `${huge} + ${nines} % =`],
      [`${hugeTotal} + 999999999 % =`, `${huge} + ${nines} % =`]
    ])('completes %j as %j, with the error', (keys, settled) => {
      expect(show(keys)).toEqual({
        settled,
        pendingOperator: '',
        isComplete: true,
        result: 'Erreur'
      });
    });

    it('starts a new expression with the next digit', () => {
      expect(show(`${hugeTotal} + 999999999 % 7 +`)).toEqual({
        settled: '7',
        pendingOperator: '+',
        isComplete: false,
        result: '7'
      });
    });

    it('keeps the number % was applied to while the share is finite', () => {
      expect(show(`${hugeTotal} + 1 % +`).settled).toBe(`${huge} + 1 %`);
    });
  });

  it('starts from the empty expression and the initial state', () => {
    expect(followKey()).toBe(EMPTY_EXPRESSION);
    expect(followKey({ key: { type: 'clearAll' } })).toBe(EMPTY_EXPRESSION);
  });

  it('leaves the expression as it is for a key the engine ignored', () => {
    const { engine, expression } = run('2 + 3 =');
    const ignored = chooseOperator({ state: engine, operator: 'x' as Operator });

    expect(ignored).toBe(engine);
    expect(followKey({ expression, key: DIGIT_KEY, before: engine, after: ignored })).toBe(
      expression
    );
  });

  it.each([undefined, { type: 'unknown' }, { type: 'operator', operator: 'x' }])(
    'leaves the expression as it is for the key %j',
    key => {
      const { engine, expression } = run('2 +');
      const after = inputDigit({ state: engine, digit: '3' });

      expect(followKey({ expression, key: key as ExpressionKey, before: engine, after })).toBe(
        expression
      );
    }
  );
});

describe('isExpressionComplete', () => {
  it.each([
    ['', false],
    ['2 +', false],
    ['2 + 3', false],
    ['2 + 3 =', true],
    ['6 / 0 =', true]
  ])('tells whether %j ends with =', (keys, expected) => {
    expect(isExpressionComplete(run(keys).expression)).toBe(expected);
  });

  it('reads no expression as not complete', () => {
    expect(isExpressionComplete()).toBe(false);
  });
});

describe('formatTerms', () => {
  it('writes the terms of an expression in French', () => {
    expect(formatTerms(run('1250 * 12 % + 3 =').expression.terms)).toBe(
      `1${NNBSP}250 × 12 % + 3 =`
    );
  });

  it('writes no term as an empty text', () => {
    expect(formatTerms()).toBe('');
    expect(formatTerms([])).toBe('');
  });

  it('writes a term of an unknown type as an empty text', () => {
    expect(formatTerms([{ type: 'unknown' } as never])).toBe('');
  });
});

describe('getExpressionText', () => {
  it('shows nothing for no expression', () => {
    expect(getExpressionText()).toEqual({ settled: '', pendingOperator: '', isComplete: false });
  });
});
