import type { ReplayedTerm } from '../../calculator/replay';
import type { ExpressionNumber, Operator } from '../../calculator/types';
import { formatCalculationCode, parseCalculationCode } from './calculationCode';
import { MAX_CALCULATION_CODE_LENGTH } from './constants';

/** A number term. */
const number = (value: string): ReplayedTerm => ({ type: 'number', value });

/** A number `%` was applied to. */
const percent = (value: string): ReplayedTerm => ({ type: 'percent', value });

/** An operator term. */
const operator = (symbol: Operator): ReplayedTerm => ({ type: 'operator', operator: symbol });

/** The terms of `1250 × 12 %`, the calculation of the Share mockup. */
const VAT_TERMS = [number('1250'), operator('*'), percent('12')];

/** A code of `10 + 1 + 1 + …` exactly as long as a link may carry. */
const LONGEST_CODE = `10${'+1'.repeat((MAX_CALCULATION_CODE_LENGTH - 2) / 2)}`;

describe('parseCalculationCode', () => {
  it('reads the calculation of the Share mockup', () => {
    expect(parseCalculationCode('1250x12%')).toEqual(VAT_TERMS);
  });

  it('reads the four operators, x for ×', () => {
    expect(parseCalculationCode('1+2-3x4/5')).toEqual([
      number('1'),
      operator('+'),
      number('2'),
      operator('-'),
      number('3'),
      operator('*'),
      number('4'),
      operator('/'),
      number('5')
    ]);
  });

  it('reads a space as +, since a form decoder reads the + of an address so', () => {
    expect(parseCalculationCode('200 10%')).toEqual([number('200'), operator('+'), percent('10')]);
    expect(parseCalculationCode('1.5e 16x2')).toEqual([
      number('1.5e+16'),
      operator('*'),
      number('2')
    ]);
  });

  it('tells the sign of a number from the operator -', () => {
    expect(parseCalculationCode('-5--2')).toEqual([number('-5'), operator('-'), number('-2')]);
    expect(parseCalculationCode('-0x5')).toEqual([number('-0'), operator('*'), number('5')]);
  });

  it('reads the numbers as the engine writes them', () => {
    expect(parseCalculationCode('0.x2')).toEqual([number('0.'), operator('*'), number('2')]);
    expect(parseCalculationCode('0.5/1e-7')).toEqual([
      number('0.5'),
      operator('/'),
      number('1e-7')
    ]);
    expect(parseCalculationCode('1.5e+16x2')).toEqual([
      number('1.5e+16'),
      operator('*'),
      number('2')
    ]);
    expect(parseCalculationCode('50%x4')).toEqual([percent('50'), operator('*'), number('4')]);
  });

  it('reads a number past 12 significant digits as a full value (Q59)', () => {
    expect(parseCalculationCode('0.3333333333333333x3')).toEqual([
      { ...number('0.333333333333'), fullValue: '0.3333333333333333', isRounded: true },
      operator('*'),
      number('3')
    ]);
    expect(parseCalculationCode('-0.3333333333333333%x15241578750190520')).toEqual([
      { ...percent('-0.333333333333'), fullValue: '-0.3333333333333333', isRounded: true },
      operator('*'),
      { ...number('1.52415787502e+16'), fullValue: '15241578750190520', isRounded: true }
    ]);
  });

  describe('the rounded mark of a number (#182)', () => {
    it('reads ~ as a rounded number, whatever its writing', () => {
      expect(parseCalculationCode('~100000000x1000')).toEqual([
        { ...number('100000000'), isRounded: true },
        operator('*'),
        number('1000')
      ]);
      expect(parseCalculationCode('~5370039409100290+1')).toEqual([
        { ...number('5.3700394091e+15'), fullValue: '5370039409100290', isRounded: true },
        operator('+'),
        number('1')
      ]);
    });

    it('reads ! as an exact number, whatever its writing', () => {
      expect(parseCalculationCode('!1234567890123456+1')).toEqual([
        number('1234567890123456'),
        operator('+'),
        number('1')
      ]);
      expect(parseCalculationCode('!1.23580245789e+16/100000')).toEqual([
        number('1.23580245789e+16'),
        operator('/'),
        number('100000')
      ]);
    });

    it('reads a mark before the sign of a number, a percent and any operand', () => {
      expect(parseCalculationCode('~-5-~-2%x!-1e+11')).toEqual([
        { ...number('-5'), isRounded: true },
        operator('-'),
        { ...percent('-2'), isRounded: true },
        operator('*'),
        number('-1e+11')
      ]);
    });

    it('reads a number without a mark as every link was read before #182', () => {
      expect(parseCalculationCode('1234567890123456+1.23456789013e+11+100000000')).toEqual([
        { ...number('1.23456789012e+15'), fullValue: '1234567890123456', isRounded: true },
        operator('+'),
        { ...number('1.23456789013e+11'), isRounded: true },
        operator('+'),
        number('100000000')
      ]);
    });

    it.each([
      ['two marks', '~~1+1'],
      ['both marks', '!~1+1'],
      ['a mark after its number', '1~+1'],
      ['a mark after a percent', '1%~+1'],
      ['a mark alone', '~+1'],
      ['a mark at the end', '1+2~'],
      ['a mark before an operator', '1~x2'],
      ['another mark', '≈1+1'],
      ['a mark still escaped', '%7E1+1']
    ])('refuses %s', (_case, code) => {
      expect(parseCalculationCode(code)).toBeNull();
    });
  });

  it('keeps a number up to 12 significant digits as it is written', () => {
    expect(parseCalculationCode('0.333333333333x1.50')).toEqual([
      number('0.333333333333'),
      operator('*'),
      number('1.50')
    ]);
  });

  it(`reads a code of ${MAX_CALCULATION_CODE_LENGTH} characters, and refuses a longer one`, () => {
    expect(LONGEST_CODE).toHaveLength(MAX_CALCULATION_CODE_LENGTH);
    expect(parseCalculationCode(LONGEST_CODE)?.at(-1)).toEqual(number('1'));
    expect(parseCalculationCode(`${LONGEST_CODE}+1`)).toBeNull();
  });

  it.each([
    ['an empty code', ''],
    ['a number alone', '150'],
    ['a percent alone', '12%'],
    ['an unknown operator', '1250*12'],
    ['the sign ×', '1250×12'],
    ['a capital X', '1250X12'],
    ['an operator at the end', '1250x'],
    ['an operator at the start', 'x12'],
    ['two operators in a row', '1x/2'],
    ['two percents', '12%%x2'],
    ['a leading zero', '007+1'],
    ['a comma for the point', '1,5+1'],
    ['two points', '1.2.3+1'],
    ['an exponent without its sign', '1e7+1'],
    ['an infinite number', 'Infinity+1'],
    ['a result after =', '1250x12%=150'],
    ['text', 'abc'],
    ['a code still escaped', '1250x12%25'],
    ['line breaks', '1+\n2']
  ])('refuses %s', (_case, code) => {
    expect(parseCalculationCode(code)).toBeNull();
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a number', 12],
    ['an object', { c: '1+1' }]
  ])('refuses %s', (_case, code) => {
    expect(parseCalculationCode(code)).toBeNull();
  });
});

describe('formatCalculationCode', () => {
  it('writes the calculation of the Share mockup', () => {
    expect(formatCalculationCode(VAT_TERMS)).toBe('1250x12%');
  });

  it('writes a code that reads back to the same terms', () => {
    const terms = [
      number('-5'),
      operator('-'),
      number('-2'),
      operator('/'),
      number('1e-7'),
      operator('+'),
      percent('0.5')
    ];

    expect(parseCalculationCode(formatCalculationCode(terms))).toEqual(terms);
  });

  it('writes the full value of a number taken from a result, which reads back the same', () => {
    const terms = [
      { ...number('0.333333333333'), fullValue: '0.3333333333333333', isRounded: true },
      operator('*'),
      { ...percent('-0.333333333333'), fullValue: '-0.3333333333333333', isRounded: true }
    ];

    expect(formatCalculationCode(terms)).toBe('0.3333333333333333x-0.3333333333333333%');
    expect(parseCalculationCode(formatCalculationCode(terms))).toEqual(terms);
  });

  describe('the rounded mark of a number (#182)', () => {
    it.each([
      ['a rounded integer the screen shows in full', { value: '100000000', isRounded: true }, '~'],
      [
        'a rounded integer whose trailing zero leaves 15 digits',
        { value: '5.3700394091e+15', fullValue: '5370039409100290', isRounded: true },
        '~'
      ],
      [
        'a rounded integer past 2^53 with a short mantissa',
        { value: '1e+21', isRounded: true },
        '~'
      ],
      ['an exact integer of 16 digits', { value: '1234567890123456' }, '!'],
      ['an exact integer past 2^53 with 12 digits', { value: '1.23580245789e+16' }, '!'],
      [
        'an exact full value of 16 digits',
        { value: '0.333333333333', fullValue: '0.3333333333333333' },
        '!'
      ]
    ])(
      'marks %s, which its writing alone would misread',
      (_case, fields: ExpressionNumber, mark) => {
        const term: ReplayedTerm = { type: 'number', ...fields };
        const terms = [term, operator('+'), number('1')];
        const code = formatCalculationCode(terms);

        expect(code).toBe(`${mark}${fields.fullValue ?? fields.value}+1`);
        expect(parseCalculationCode(code)).toEqual(terms);
      }
    );

    it.each([
      ['a rounded third', { value: '0.333333333333', fullValue: '0.3333333333333333' }, true],
      ['a rounded result in exponent notation', { value: '1.23456789013e+11' }, true],
      ['an exact integer the screen shows in full', { value: '100000000' }, false],
      ['an exact typed number', { value: '1.50' }, false],
      ['an exact integer past 2^53 with a short mantissa', { value: '1e+21' }, false]
    ])(
      'leaves %s, which its writing reads right, without a mark',
      (_case, fields: ExpressionNumber, isRounded) => {
        const term: ReplayedTerm = isRounded
          ? { type: 'number', ...fields, isRounded: true }
          : { type: 'number', ...fields };
        const terms = [term, operator('*'), number('3')];

        expect(formatCalculationCode(terms)).toBe(`${fields.fullValue ?? fields.value}x3`);
        expect(parseCalculationCode(formatCalculationCode(terms))).toEqual(terms);
      }
    );

    it('writes the mark before the number and its percent after it', () => {
      const terms = [
        { ...percent('-100000000'), isRounded: true },
        operator('-'),
        { ...number('-1234567890123456') }
      ];

      expect(formatCalculationCode(terms)).toBe('~-100000000%-!-1234567890123456');
      expect(parseCalculationCode(formatCalculationCode(terms))).toEqual(terms);
    });
  });

  it('writes nothing for no term', () => {
    expect(formatCalculationCode([])).toBe('');
    expect(formatCalculationCode()).toBe('');
  });
});
