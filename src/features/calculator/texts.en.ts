import type { CalculatorTexts, NumberFormat } from './texts';

/** How English writes numbers, as in `1,250.75` and `12%`. */
export const ENGLISH_NUMBER_FORMAT: Readonly<NumberFormat> = Object.freeze({
  thousandsSeparator: ',',
  decimalMark: '.',
  percentSuffix: '%',
  error: 'Error'
});

/** Texts of the calculator in English. */
export const ENGLISH_CALCULATOR_TEXTS: Readonly<CalculatorTexts> = Object.freeze({
  label: 'Calculator',
  copyResult: 'Copy the result',
  keyNames: {
    toggleSign: 'Change sign',
    percent: 'Percent',
    divide: 'Divide',
    multiply: 'Multiply',
    subtract: 'Minus',
    add: 'Plus',
    decimalMark: 'Decimal point',
    equals: 'Equals',
    allClear: 'AC, clear all',
    clearEntry: 'C, clear entry'
  }
});
