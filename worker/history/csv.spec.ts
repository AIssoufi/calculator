import { formatTerms } from '../../src/features/calculator/expression';
import { createTestEntry } from '../../src/features/history/testUtils';
import { CSV_BYTE_ORDER_MARK } from './constants';
import { escapeCsvField, formatCsvDate, formatHistoryCsv, guardFormula, readTimeZone } from './csv';

// The CSV file of « Exporter mon historique (CSV) » (decision 0018).

// The calculations the screen writes never start as a formula: a spy lets a test write one that
// does, to check that the column of the calculation is guarded too (#300).
vi.mock('../../src/features/calculator/expression', async importOriginal => {
  const actual = await importOriginal<typeof import('../../src/features/calculator/expression')>();

  return { ...actual, formatTerms: vi.fn(actual.formatTerms) };
});

/** 9 December 2026 at 13:32 UTC: 14:32 in Paris, in winter. */
const DECEMBER_9 = Date.UTC(2026, 11, 9, 13, 32);

/** 1 July 2026 at 13:32 UTC: 15:32 in Paris, in summer. */
const JULY_1 = Date.UTC(2026, 6, 1, 13, 32);

/** The narrow no-break space of the thousands, as the screen writes them. */
const THIN_SPACE = String.fromCharCode(0x202f);

describe('readTimeZone', () => {
  it.each([
    ['Europe/Paris', 'Europe/Paris'],
    ['America/New_York', 'America/New_York'],
    ['UTC', 'UTC']
  ])('reads %s', (value, expected) => {
    expect(readTimeZone(value)).toBe(expected);
  });

  it.each([[null], [''], ['Mars/Olympus'], ['../../etc'], ['Europe/Paris; drop']])(
    'falls back to UTC for %j',
    value => {
      expect(readTimeZone(value)).toBe('UTC');
    }
  );
});

describe('formatCsvDate', () => {
  it.each([
    [DECEMBER_9, 'Europe/Paris', '2026-12-09 14:32'],
    [JULY_1, 'Europe/Paris', '2026-07-01 15:32'],
    [DECEMBER_9, 'UTC', '2026-12-09 13:32'],
    [Date.UTC(2026, 11, 31, 23, 30), 'Europe/Paris', '2027-01-01 00:30'],
    [Date.UTC(2026, 0, 1, 0, 5), 'America/New_York', '2025-12-31 19:05']
  ])('writes %d in %s as %s', (timestamp, timeZone, expected) => {
    expect(formatCsvDate({ timestamp, timeZone })).toBe(expected);
  });

  it('writes midnight as 00, never 24', () => {
    expect(formatCsvDate({ timestamp: Date.UTC(2026, 11, 9), timeZone: 'UTC' })).toBe(
      '2026-12-09 00:00'
    );
  });

  it.each([[Number.NaN], [Number.POSITIVE_INFINITY]])('writes nothing for %d', timestamp => {
    expect(formatCsvDate({ timestamp, timeZone: 'UTC' })).toBe('');
  });
});

describe('escapeCsvField', () => {
  it.each([
    ['Loyer', 'Loyer'],
    ['', ''],
    ['Loyer; charges', '"Loyer; charges"'],
    ['Le "bon" prix', '"Le ""bon"" prix"'],
    ['ligne\nsuivante', '"ligne\nsuivante"'],
    ['retour\r', '"retour\r"'],
    ['1,5', '1,5']
  ])('writes %j as %j', (value, expected) => {
    expect(escapeCsvField(value)).toBe(expected);
  });
});

describe('guardFormula', () => {
  it.each([
    ['=1+1', "'=1+1"],
    ['+33 6', "'+33 6"],
    ['-5 de remise', "'-5 de remise"],
    ['@SOMME', "'@SOMME"],
    ['\tTabulation', "'\tTabulation"],
    ['TVA = 20 %', 'TVA = 20 %'],
    ['', '']
  ])('writes %j as %j', (note, expected) => {
    expect(guardFormula(note)).toBe(expected);
  });
});

describe('formatHistoryCsv', () => {
  it('starts with the byte order mark and the names of the columns, lines ending in CRLF', () => {
    const csv = formatHistoryCsv({ entries: [], timeZone: 'UTC' });

    expect(csv).toBe(`${CSV_BYTE_ORDER_MARK}Date;Calcul;Résultat;Note;Épinglé\r\n`);
  });

  it('writes a line per entry, in their order', () => {
    const entries = [
      createTestEntry({ createdAt: DECEMBER_9, note: 'TVA facture Dupont', pinned: true }),
      createTestEntry({
        createdAt: JULY_1,
        expression: [
          { type: 'number', value: '-2.5' },
          { type: 'operator', operator: '-' },
          { type: 'number', value: '1250.75' }
        ],
        result: '-1253.25'
      })
    ];

    const lines = formatHistoryCsv({ entries, timeZone: 'Europe/Paris' }).split('\r\n');

    expect(lines.slice(1)).toEqual([
      `2026-12-09 14:32;1${THIN_SPACE}250 × 12 %;150;TVA facture Dupont;oui`,
      `2026-07-01 15:32;−2,5 − 1${THIN_SPACE}250,75;-1253,25;;non`,
      ''
    ]);
  });

  it('quotes a note with a separator, and guards one that would run as a formula', () => {
    const entries = [createTestEntry({ createdAt: DECEMBER_9, note: '=SOMME(A1;A2)' })];

    const [, line] = formatHistoryCsv({ entries, timeZone: 'UTC' }).split('\r\n');

    expect(line).toBe(`2026-12-09 13:32;1${THIN_SPACE}250 × 12 %;150;"'=SOMME(A1;A2)";non`);
  });

  it('guards a calculation that would run as a formula, and never the result', () => {
    vi.mocked(formatTerms).mockReturnValueOnce('-7,25 × 2');

    const entries = [createTestEntry({ createdAt: DECEMBER_9, result: '-14.5' })];
    const [, line] = formatHistoryCsv({ entries, timeZone: 'UTC' }).split('\r\n');

    expect(line).toBe("2026-12-09 13:32;'-7,25 × 2;-14,5;;non");
  });

  it('keeps a calculation that starts with the minus sign of the screen, which runs no formula', () => {
    const entries = [
      createTestEntry({
        createdAt: DECEMBER_9,
        expression: [
          { type: 'number', value: '-7.25' },
          { type: 'operator', operator: '*' },
          { type: 'number', value: '2' }
        ],
        result: '-14.5'
      })
    ];
    const [, line] = formatHistoryCsv({ entries, timeZone: 'UTC' }).split('\r\n');

    expect(line).toBe('2026-12-09 13:32;\u22127,25 × 2;-14,5;;non');
  });

  it('writes a result in exponent notation as a spreadsheet reads it back', () => {
    const entries = [createTestEntry({ createdAt: DECEMBER_9, result: '1.52415787502e+16' })];

    expect(formatHistoryCsv({ entries, timeZone: 'UTC' })).toContain(';1,52415787502e+16;');
  });
});
