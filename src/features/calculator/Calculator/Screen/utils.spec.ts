import {
  estimateResultWidth,
  getResultClassName,
  getScreenClassName,
  isMediumResult
} from './utils';

const NNBSP = '\u202F';
const MINUS = '\u2212';

describe('isMediumResult', () => {
  it.each([
    ['0', false],
    ['Erreur', false],
    [`1${NNBSP}250${NNBSP}000`, false],
    ['123456789', false],
    [`12${NNBSP}500${NNBSP}000`, true],
    [`${MINUS}0,12345678`, true],
    ['1,52415787502e+16', true]
  ])('tells whether %j takes result-md', (text, expected) => {
    expect(isMediumResult(text)).toBe(expected);
  });

  it.each([undefined, null, 1250000, ['1', '2']])('keeps result-xl for %j', value => {
    expect(isMediumResult(value)).toBe(false);
  });
});

describe('estimateResultWidth', () => {
  it('adds the advance of each character', () => {
    expect(estimateResultWidth('150')).toBe(1.592);
  });

  it('counts the narrow spaces, the comma, the sign and the exponent', () => {
    // 1 250 000: 0.366 + 0.334 + 0.558 + 0.59 + 0.636 + 0.334 + 3 × 0.636
    expect(estimateResultWidth(`1${NNBSP}250${NNBSP}000`)).toBe(4.726);
    // −2,5e−8: 0.548 + 0.558 + 0.217 + 0.59 + 0.568 + 0.548 + 0.622
    expect(estimateResultWidth(`${MINUS}2,5e${MINUS}8`)).toBe(3.651);
  });

  it('gives a number in English the width of its point and of its commas', () => {
    // 1,250.5: 0.366 + 0.217 + 0.558 + 0.59 + 0.636 + 0.217 + 0.59
    expect(estimateResultWidth('1,250.5')).toBe(3.174);
  });

  it('gives a character it does not know the width of the widest digit', () => {
    // Erreur: five letters of 0.636, and the e of an exponent, 0.568.
    expect(estimateResultWidth('Erreur')).toBe(3.748);
  });

  it.each(['', '0', undefined, null, 12])('gives at least 1 em to %j', value => {
    expect(estimateResultWidth(value)).toBe(1);
  });
});

describe('getResultClassName', () => {
  it('gives result-xl up to 9 characters, and result-md beyond', () => {
    expect(getResultClassName('123456789')).toBe('e-screen__result');
    expect(getResultClassName('1234567890')).toBe('e-screen__result e-screen__result--md');
  });

  it('gives result-xl to a value that is not a text', () => {
    expect(getResultClassName(undefined)).toBe('e-screen__result');
  });
});

describe('getScreenClassName', () => {
  it('turns the screen red during an error', () => {
    expect(getScreenClassName(true)).toBe('e-screen is-error');
  });

  it.each([false, undefined, null, 'true', 1])('keeps the screen as it is for %j', value => {
    expect(getScreenClassName(value)).toBe('e-screen');
  });
});
