import { ENGLISH_TRANSLATIONS } from '../../../app/english';
import { setLanguage } from '../../language/language';
import { createTestEntry } from '../testUtils';
import type { HistoryTerm } from '../types';
import { filterEntries, getSearchableFields, normalizeSearchText } from './search';

/** Terms of `2400 ÷ 12`. */
const DIVISION: HistoryTerm[] = [
  { type: 'number', value: '2400' },
  { type: 'operator', operator: '/' },
  { type: 'number', value: '12' }
];

/** Terms of `38.5 + 12.9 - -7.25`. */
const DECIMALS: HistoryTerm[] = [
  { type: 'number', value: '38.5' },
  { type: 'operator', operator: '+' },
  { type: 'number', value: '12.9' },
  { type: 'operator', operator: '-' },
  { type: 'number', value: '-7.25' }
];

const percentEntry = createTestEntry({ note: 'TVA facture Dupont' });
const divisionEntry = createTestEntry({
  expression: DIVISION,
  result: '200',
  note: 'Loyer partagé'
});
const decimalsEntry = createTestEntry({ expression: DECIMALS, result: '58.65' });
const entries = [percentEntry, divisionEntry, decimalsEntry];

describe('normalizeSearchText', () => {
  it('drops the spaces, the narrow no-break spaces of the thousands included', () => {
    expect(normalizeSearchText('1\u202F250 × 12 %')).toBe('1250×12%');
  });

  it('turns a decimal comma into a point and the minus sign into a hyphen', () => {
    expect(normalizeSearchText('\u22121 250,75')).toBe('-1250.75');
  });

  it('drops the commas of the thousands and keeps the point in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    expect(normalizeSearchText('\u22121,250.75')).toBe('-1250.75');
    expect(normalizeSearchText('1,234,567 × 12%')).toBe('1234567×12%');
  });

  it('drops the case and the accents', () => {
    expect(normalizeSearchText('Loyer PARTAGÉ, épinglé')).toBe('loyerpartage.epingle');
  });

  it.each([[undefined], [null], [1250], [{}]])('gives an empty text for %j', value => {
    expect(normalizeSearchText(value)).toBe('');
  });
});

describe('getSearchableFields', () => {
  it('writes the calculation as the screen does, and gives the note apart', () => {
    expect(getSearchableFields(percentEntry)).toEqual([
      '1\u202F250 × 12 % = 150',
      'TVA facture Dupont'
    ]);
  });
});

describe('filterEntries', () => {
  it('finds a number without its spaces: 1250 finds 1 250', () => {
    expect(filterEntries({ entries, query: '1250' })).toEqual([percentEntry]);
  });

  it('finds a number typed with its spaces, narrow or not', () => {
    expect(filterEntries({ entries, query: '1 250' })).toEqual([percentEntry]);
    expect(filterEntries({ entries, query: '2\u202F400' })).toEqual([divisionEntry]);
  });

  it('treats . and , alike', () => {
    expect(filterEntries({ entries, query: '58.65' })).toEqual([decimalsEntry]);
    expect(filterEntries({ entries, query: '12,9' })).toEqual([decimalsEntry]);
  });

  it('finds the calculations as the screen writes them in English', () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

    expect(filterEntries({ entries, query: '1,250' })).toEqual([percentEntry]);
    expect(filterEntries({ entries, query: '1250' })).toEqual([percentEntry]);
    expect(filterEntries({ entries, query: '1,250 × 12%' })).toEqual([percentEntry]);
    expect(filterEntries({ entries, query: '58.65' })).toEqual([decimalsEntry]);
    expect(filterEntries({ entries, query: '9,999' })).toEqual([]);
  });

  it('finds the result, a negative number and an operator', () => {
    expect(filterEntries({ entries, query: '= 200' })).toEqual([divisionEntry]);
    expect(filterEntries({ entries, query: '-7,25' })).toEqual([decimalsEntry]);
    expect(filterEntries({ entries, query: '÷' })).toEqual([divisionEntry]);
  });

  it('finds a note whatever its case and accents', () => {
    expect(filterEntries({ entries, query: 'tva' })).toEqual([percentEntry]);
    expect(filterEntries({ entries, query: 'partage' })).toEqual([divisionEntry]);
  });

  it('finds 12 in several entries, in their order', () => {
    expect(filterEntries({ entries, query: '12' })).toEqual(entries);
  });

  it('finds a number taken from a result as shown, not by its full value', () => {
    const entry = createTestEntry({
      expression: [
        { type: 'number', value: '0.333333333333', fullValue: '0.3333333333333333' },
        { type: 'operator', operator: '*' },
        { type: 'number', value: '3' }
      ],
      result: '1'
    });

    expect(filterEntries({ entries: [entry], query: '0,333333333333 × 3' })).toEqual([entry]);
    expect(filterEntries({ entries: [entry], query: '0.3333333333333333' })).toEqual([]);
  });

  it('finds nothing for a text no entry holds', () => {
    expect(filterEntries({ entries, query: '9999' })).toEqual([]);
  });

  it('never joins the result and the note into a number neither holds', () => {
    const entry = createTestEntry({ expression: DIVISION, result: '12', note: '50 €' });

    expect(filterEntries({ entries: [entry], query: '1250' })).toEqual([]);
    expect(filterEntries({ entries: [entry], query: '= 12' })).toEqual([entry]);
    expect(filterEntries({ entries: [entry], query: '50 €' })).toEqual([entry]);
  });

  it.each([[''], ['   '], [undefined], [null]])('keeps every entry for the search %j', query => {
    expect(filterEntries({ entries, query })).toBe(entries);
  });

  it('finds nothing in an empty history', () => {
    expect(filterEntries({ entries: [], query: '12' })).toEqual([]);
  });
});
