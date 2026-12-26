import calculatorReducer, {
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent
} from '../../calculator/calculatorSlice';
import { NUMBER_FORMAT } from '../../calculator/texts';
import { formatTerms } from '../../calculator/expression';
import { markAsRead } from '../../calculator/fullValue';
import type { ReplayedTerm } from '../../calculator/replay';
import { MAX_NOTE_LENGTH } from '../../history/constants';
import { getRecordedCalculation } from '../../history/utils/recording';
import {
  cleanSharedNote,
  createSharedLink,
  createSharedSearch,
  parseSharedLink,
  removeSharedLinkParams
} from './link';

const THOUSANDS_SEPARATOR = NUMBER_FORMAT.thousandsSeparator;

/** The query of the Share mockup. */
const VAT_SEARCH = '?c=1250x12%25&n=TVA+facture+Dupont';

/** The terms of `1250 × 12 %`. */
const VAT_TERMS: ReplayedTerm[] = [
  { type: 'number', value: '1250' },
  { type: 'operator', operator: '*' },
  { type: 'percent', value: '12' }
];

/** The state of `1250 × 12 % =`, as the keys give it. */
const VAT_STATE = [
  ...['1', '2', '5', '0'].map(digit => pressDigit(digit)),
  pressOperator('*'),
  pressDigit('1'),
  pressDigit('2'),
  pressPercent(),
  pressEquals()
].reduce(calculatorReducer, calculatorReducer(undefined, { type: 'init' }));

describe('parseSharedLink', () => {
  it('replays the calculation of the Share mockup, with its note', () => {
    const shared = parseSharedLink(VAT_SEARCH);

    expect(shared?.calculator).toEqual(VAT_STATE);
    expect(formatTerms(shared?.calculator.expression.terms)).toBe(
      `1${THOUSANDS_SEPARATOR}250 × 12 % =`
    );
    expect(shared?.recorded).toEqual({
      expression: VAT_TERMS,
      result: '150',
      isResultRounded: false,
      note: 'TVA facture Dupont'
    });
  });

  it('computes the result again, whatever other parameter the link holds', () => {
    expect(parseSharedLink('?c=1250x12%25&r=999&result=999')?.recorded.result).toBe('150');
  });

  it('reads + as an operator, raw or escaped', () => {
    expect(parseSharedLink('?c=200+10%25')?.recorded.result).toBe('220');
    expect(parseSharedLink('?c=200%2B10%25')?.recorded.result).toBe('220');
  });

  it('reads a % left unescaped', () => {
    expect(parseSharedLink('?c=1250x12%')?.recorded.result).toBe('150');
  });

  it('shows a full value rounded, computes with it, and keeps it in the row to add', () => {
    const shared = parseSharedLink('?c=0.3333333333333333x3');

    expect(formatTerms(shared?.calculator.expression.terms)).toBe('0,333333333333 × 3 =');
    expect(shared?.calculator.engine.entry).toBe('1');
    expect(shared?.recorded).toEqual({
      expression: [
        {
          type: 'number',
          value: '0.333333333333',
          fullValue: '0.3333333333333333',
          isRounded: true
        },
        { type: 'operator', operator: '*' },
        { type: 'number', value: '3' }
      ],
      result: '1',
      isResultRounded: true,
      note: ''
    });
  });

  it('computes a rounded number without a full value as it is written', () => {
    expect(parseSharedLink('?c=0.333333333333x3')?.recorded.result).toBe('0.999999999999');
  });

  it('gives no note when the link has none, or an empty one', () => {
    expect(parseSharedLink('?c=1x2')?.recorded.note).toBe('');
    expect(parseSharedLink('?c=1x2&n=')?.recorded.note).toBe('');
    expect(parseSharedLink('?c=1x2&n=+++')?.recorded.note).toBe('');
  });

  it('keeps a note in any script, escaped as a form does', () => {
    const note = 'Café ☕ für 2 – 東京 🇯🇵';

    expect(parseSharedLink(`?c=1x2&${new URLSearchParams({ n: note })}`)?.recorded.note).toBe(note);
  });

  it('cuts a note over 60 characters', () => {
    const note = 'é'.repeat(MAX_NOTE_LENGTH + 5);

    expect(parseSharedLink(`?c=1x2&n=${encodeURIComponent(note)}`)?.recorded.note).toBe(
      'é'.repeat(MAX_NOTE_LENGTH)
    );
  });

  it.each([
    ['no query', ''],
    ['no calculation', '?n=TVA'],
    ['an empty calculation', '?c='],
    ['a calculation without an operator', '?c=150'],
    ['an unknown operator', '?c=1250*12'],
    ['a division by zero', '?c=1/0'],
    ['a result too large for the engine', '?c=1e300x1e300'],
    ['a calculation too long', `?c=1${'+1'.repeat(500)}`],
    ['an escaped space before an operator', '?c=50%20x2']
  ])('refuses %s', (_case, search) => {
    expect(parseSharedLink(search)).toBeNull();
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a number', 12]
  ])('refuses %s', (_case, search) => {
    expect(parseSharedLink(search)).toBeNull();
  });
});

describe('createSharedSearch', () => {
  it('writes the query of the Share mockup', () => {
    expect(createSharedSearch({ terms: VAT_TERMS, note: 'TVA facture Dupont' })).toBe(VAT_SEARCH);
  });

  it('writes a query that reads back to the same calculation and note', () => {
    const terms: ReplayedTerm[] = [
      { type: 'number', value: '-5' },
      { type: 'operator', operator: '+' },
      { type: 'percent', value: '1e-7' }
    ];
    const note = 'Café & thé = 2 + 2 ?';
    const shared = parseSharedLink(createSharedSearch({ terms, note }));

    expect(shared?.recorded.expression).toEqual(terms);
    expect(shared?.recorded.note).toBe(note);
  });

  it('leaves the note out when there is none', () => {
    expect(createSharedSearch({ terms: VAT_TERMS })).toBe('?c=1250x12%25');
    expect(createSharedSearch({ terms: VAT_TERMS, note: '  ' })).toBe('?c=1250x12%25');
  });

  it('writes the note cleaned, as the link would read it', () => {
    expect(createSharedSearch({ terms: VAT_TERMS, note: ' TVA\n Dupont ' })).toBe(
      '?c=1250x12%25&n=TVA+Dupont'
    );
  });

  it('writes no link for a calculation a link cannot carry', () => {
    const longTerms = Array.from({ length: 501 }, (_, index): ReplayedTerm[] =>
      index === 0
        ? [{ type: 'number', value: '1' }]
        : [
            { type: 'operator', operator: '+' },
            { type: 'number', value: '1' }
          ]
    ).flat();

    expect(createSharedSearch({ terms: longTerms })).toBeNull();
    expect(createSharedSearch({ terms: [{ type: 'number', value: '150' }] })).toBeNull();
    expect(createSharedSearch({ terms: [] })).toBeNull();
    expect(createSharedSearch()).toBeNull();
  });
});

describe('createSharedLink', () => {
  /** Origin of the site. */
  const ORIGIN = 'https://calculator.issoufi.fr';

  it('writes the link of the Share mockup, whose calculation gives back its result', () => {
    expect(
      createSharedLink({
        terms: VAT_TERMS,
        result: '150',
        note: 'TVA facture Dupont',
        origin: ORIGIN
      })
    ).toBe(`${ORIGIN}/${VAT_SEARCH}`);
  });

  it('writes the full value of a rounded result, which gives it back', () => {
    const terms: ReplayedTerm[] = [
      { type: 'number', value: '0.333333333333', fullValue: '0.3333333333333333', isRounded: true },
      { type: 'operator', operator: '*' },
      { type: 'number', value: '3' }
    ];
    const link = createSharedLink({ terms, result: '1', origin: ORIGIN });

    expect(link).toBe(`${ORIGIN}/?c=0.3333333333333333x3`);
    expect(parseSharedLink(new URL(link).search)?.recorded.result).toBe('1');
  });

  it('writes no link for a row kept before #149, which gives another result', () => {
    const terms: ReplayedTerm[] = [
      { type: 'number', value: '0.333333333333' },
      { type: 'operator', operator: '*' },
      { type: 'number', value: '3' }
    ];

    expect(createSharedLink({ terms, result: '1', origin: ORIGIN })).toBe('');
    expect(createSharedLink({ terms, result: '0.999999999999', origin: ORIGIN })).toBe(
      `${ORIGIN}/?c=0.333333333333x3`
    );
  });

  it('writes the full value of a rounded integer, which gives back its rounded result', () => {
    const terms: ReplayedTerm[] = [
      {
        type: 'number',
        value: '5.3700394091e+15',
        fullValue: '5370039409100289',
        isRounded: true
      },
      { type: 'operator', operator: '+' },
      { type: 'number', value: '1' }
    ];
    const link = createSharedLink({ terms, result: '5.3700394091e+15', origin: ORIGIN });

    expect(link).toBe(`${ORIGIN}/?c=5370039409100289+1`);
    expect(parseSharedLink(new URL(link).search)?.recorded.result).toBe('5.3700394091e+15');
  });

  describe('the rounded mark of each number (#182)', () => {
    /** Presses the keys of a calculation, and gives the row the history adds for its last `=`. */
    const recordKeys = (keys: string) => {
      const actions = [...keys.replace(/ /g, '')].map(key => {
        if (key === '=') {
          return pressEquals();
        }

        if (key === '.') {
          return pressDecimalPoint();
        }

        const isOperatorKey = ['+', '-', '*', '/'].includes(key);

        return isOperatorKey ? pressOperator(key as '+' | '-' | '*' | '/') : pressDigit(key);
      });
      const initial = calculatorReducer(undefined, { type: 'init' });
      const before = actions.slice(0, -1).reduce(calculatorReducer, initial);
      const after = calculatorReducer(before, pressEquals());

      return getRecordedCalculation({
        before: before.engine,
        after: after.engine,
        expression: after.expression
      });
    };

    /** Writes the link of the row of a calculation, and gives the row the link opens with. */
    const shareKeys = (keys: string) => {
      const row = recordKeys(keys);
      const link = createSharedLink({
        terms: row?.expression,
        result: row?.result,
        origin: ORIGIN
      });

      return { row, link, opened: link ? parseSharedLink(new URL(link).search) : null };
    };

    it('writes the link of an exact integer of 16 digits taken from a result', () => {
      const { row, link, opened } = shareKeys('123456789 * 10000000 = + 123456 = + 1 =');

      expect(formatTerms(row?.expression)).toBe(
        `1${THOUSANDS_SEPARATOR}234${THOUSANDS_SEPARATOR}567${THOUSANDS_SEPARATOR}890` +
          `${THOUSANDS_SEPARATOR}123${THOUSANDS_SEPARATOR}456 + 1`
      );
      expect(link).toBe(`${ORIGIN}/?c=!1234567890123456+1`);
      expect(opened?.recorded.result).toBe('1234567890123457');
      expect(opened?.recorded.expression).toEqual(row?.expression);
    });

    it('gives back 5,3700394091e+15 for 9539234.09 × 562942408 = + 1 =', () => {
      const { link, opened } = shareKeys('9539234.09 * 562942408 = + 1 =');

      expect(link).toBe(`${ORIGIN}/?c=5370039409100289+1`);
      expect(opened?.recorded.result).toBe('5.3700394091e+15');
    });

    it('marks a rounded integer whose trailing zero leaves 15 digits', () => {
      const { link, opened } = shareKeys('9539234.09 * 562942408 = + 1 = + 1 =');

      expect(link).toBe(`${ORIGIN}/?c=~5370039409100290+1`);
      expect(opened?.recorded.result).toBe('5.3700394091e+15');
    });

    it('marks a rounded result the screen shows in full: 1 ÷ 3 = × 300000000 = × 1000 =', () => {
      const { row, link, opened } = shareKeys('1 / 3 = * 300000000 = * 1000 =');

      expect(row?.result).toBe('1e+11');
      expect(link).toBe(`${ORIGIN}/?c=~100000000x1000`);
      expect(opened?.recorded).toEqual({ ...row, note: '' });
    });

    it('gives back the row of each calculation, its full value and its mark included', () => {
      const keys = [
        '1 / 3 = * 3 =',
        '1 / 3 = * 300000000 =',
        '123456789 * 123456789 = / 123456789 =',
        '123456789 * 1001 = * 100000 = / 100000 =',
        '2 * 1.1 = =',
        '0.1 * 3 = * 100000000 = * 10000 ='
      ];

      keys.forEach(sequence => {
        const { row, opened } = shareKeys(sequence);

        expect(opened?.recorded).toEqual({ ...row, note: '' });
      });
    });
  });

  describe('a link written before #182, without marks', () => {
    it.each([
      ['0.3333333333333333x3', '1'],
      ['5370039409100289+1', '5.3700394091e+15'],
      ['5370039409100290+1', '5370039409100291'],
      ['1234567890123456+1', '1.23456789012e+15'],
      ['100000000x1000', '100000000000'],
      ['1.23456789013e+11x1', '1.23456789013e+11'],
      ['1e+21/100000000', '10000000000000']
    ])('opens %j with the same result as before, %j', (code, result) => {
      expect(parseSharedLink(`?c=${code}`)?.recorded.result).toBe(result);
    });
  });

  it('writes the link of a row kept before #182 as before', () => {
    const oldTerms: ReplayedTerm[] = [
      { type: 'number', value: '5.3700394091e+15', fullValue: '5370039409100289' },
      { type: 'operator', operator: '+' },
      { type: 'number', value: '1' }
    ];
    const terms = oldTerms.map(term =>
      term.type === 'operator' ? term : { ...term, ...markAsRead(term) }
    );

    expect(createSharedLink({ terms, result: '5.3700394091e+15', origin: ORIGIN })).toBe(
      `${ORIGIN}/?c=5370039409100289+1`
    );
  });

  it('writes the link of an exact integer product, which gives it back', () => {
    const terms: ReplayedTerm[] = [
      { type: 'number', value: '1234567.1' },
      { type: 'operator', operator: '*' },
      { type: 'number', value: '100000' }
    ];
    const link = createSharedLink({ terms, result: '123456710000', origin: ORIGIN });

    expect(link).toBe(`${ORIGIN}/?c=1234567.1x100000`);
    expect(parseSharedLink(new URL(link).search)?.recorded.result).toBe('123456710000');
  });

  it('writes no link for a calculation a link cannot carry, or without a result', () => {
    expect(
      createSharedLink({ terms: [{ type: 'number', value: '150' }], result: '150', origin: ORIGIN })
    ).toBe('');
    expect(createSharedLink({ terms: VAT_TERMS, origin: ORIGIN })).toBe('');
    expect(createSharedLink({ origin: ORIGIN })).toBe('');
  });

  it.each(['', 'null'])('writes no link on the origin %j, which is not one', origin => {
    expect(createSharedLink({ terms: VAT_TERMS, result: '150', origin })).toBe('');
  });
});

describe('cleanSharedNote', () => {
  it('keeps one space for each run of spaces, line breaks or control characters', () => {
    expect(cleanSharedNote('TVA\n\tfacture   Dupont')).toBe('TVA facture Dupont');
    expect(cleanSharedNote(`TVA${String.fromCharCode(0)}Dupont`)).toBe('TVA Dupont');
  });

  it('takes out the characters that change the direction of the text', () => {
    const rightToLeftOverride = String.fromCodePoint(0x202e);
    const popDirectionalFormatting = String.fromCodePoint(0x202c);

    expect(cleanSharedNote(`TVA ${rightToLeftOverride}tnopuD${popDirectionalFormatting}`)).toBe(
      'TVA tnopuD'
    );
  });

  it('keeps the joiners of an emoji', () => {
    const family = '👨‍👩‍👧';

    expect(cleanSharedNote(`Famille ${family}`)).toBe(`Famille ${family}`);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a number', 12]
  ])('gives no note for %s', (_case, note) => {
    expect(cleanSharedNote(note)).toBe('');
  });
});

describe('removeSharedLinkParams', () => {
  /** A location and a history whose `replaceState` records the address it gets. */
  const createWindow = (href: string) => ({
    location: { href },
    history: { state: { from: 'test' }, replaceState: vi.fn() }
  });

  it('takes c and n out of the address, keeping the rest and the state', () => {
    const { location, history } = createWindow(
      'https://calculator.issoufi.fr/?c=1250x12%25&utm=x&n=TVA#top'
    );

    removeSharedLinkParams({ location, history });

    expect(history.replaceState).toHaveBeenCalledWith(
      { from: 'test' },
      '',
      new URL('https://calculator.issoufi.fr/?utm=x#top')
    );
  });

  it('leaves an address without them as it is', () => {
    const { location, history } = createWindow('https://calculator.issoufi.fr/?utm=x');

    removeSharedLinkParams({ location, history });

    expect(history.replaceState).not.toHaveBeenCalled();
  });
});
