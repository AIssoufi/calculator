import { DISPLAY_MINUS_SIGN } from '../../calculator/constants';
import { NUMBER_FORMAT } from '../../calculator/texts';
import type { HistoryTerm } from '../../history/types';
import { formatShareText, getImageFileName } from './shareText';

const THOUSANDS_SEPARATOR = NUMBER_FORMAT.thousandsSeparator;

/** Terms of the calculation of the Share mockup, `1250 × 12 %`. */
const VAT_TERMS: HistoryTerm[] = [
  { type: 'number', value: '1250' },
  { type: 'operator', operator: '*' },
  { type: 'percent', value: '12' }
];

/** The calculation of the Share mockup as the screen writes it. */
const VAT_TEXT = `1${THOUSANDS_SEPARATOR}250 × 12 % = 150`;

describe('formatShareText', () => {
  it('writes the calculation, its result and its note after a middle dot', () => {
    expect(formatShareText({ terms: VAT_TERMS, result: '150', note: 'TVA facture Dupont' })).toBe(
      `${VAT_TEXT} · TVA facture Dupont`
    );
  });

  it.each([
    ['no note', undefined],
    ['an empty note', ''],
    ['a note of spaces', '   '],
    ['a note that is not a text', 12]
  ])('writes the calculation alone for %s', (_case, note) => {
    expect(formatShareText({ terms: VAT_TERMS, result: '150', note })).toBe(VAT_TEXT);
  });

  it('cleans the note as the link does', () => {
    const rightToLeftOverride = String.fromCodePoint(0x202e);

    expect(
      formatShareText({
        terms: VAT_TERMS,
        result: '150',
        note: ` TVA\n${rightToLeftOverride}facture  Dupont `
      })
    ).toBe(`${VAT_TEXT} · TVA facture Dupont`);
  });

  it('keeps a note of non-ASCII characters, and cuts one over 60 characters', () => {
    const note = 'Café crème à Noël – 日本語 ✓';

    expect(formatShareText({ terms: VAT_TERMS, result: '150', note })).toBe(
      `${VAT_TEXT} · ${note}`
    );
    expect(
      formatShareText({ terms: VAT_TERMS, result: '150', note: 'a'.repeat(80) }).endsWith(
        ` · ${'a'.repeat(60)}`
      )
    ).toBe(true);
  });

  it('writes a negative or decimal result in French', () => {
    const terms: HistoryTerm[] = [
      { type: 'number', value: '2.5' },
      { type: 'operator', operator: '-' },
      { type: 'number', value: '9.75' }
    ];

    expect(formatShareText({ terms, result: '-7.25' })).toBe(
      `2,5 − 9,75 = ${DISPLAY_MINUS_SIGN}7,25`
    );
  });

  it.each([
    ['no parameter', undefined],
    ['no term', { terms: [], result: '150' }],
    ['no result', { terms: VAT_TERMS }],
    ['a result that is not a text', { terms: VAT_TERMS, result: 150 }]
  ])('writes nothing for %s', (_case, params) => {
    expect(formatShareText(params)).toBe('');
  });
});

describe('getImageFileName', () => {
  it.each([
    ['150', 'calcul-150.png'],
    ['1250.75', 'calcul-1250,75.png'],
    ['-7.25', 'calcul--7,25.png'],
    ['1250000', 'calcul-1250000.png'],
    ['1.5e+16', 'calcul-1,5e+16.png']
  ])('names the image of %s %s, without a space', (result, name) => {
    expect(getImageFileName(result)).toBe(name);
  });

  it.each([
    ['no result', undefined],
    ['an empty result', ''],
    ['a number that is not a text', 150],
    ['a path', '../150'],
    ['a forbidden character', '150/2']
  ])('names the image calcul.png for %s', (_case, result) => {
    expect(getImageFileName(result)).toBe('calcul.png');
  });
});
