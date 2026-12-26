import { NUMBER_FORMAT } from './texts';
import { getDisplayValue } from './engine';
import { formatDisplayNumber } from './format';
import { explainOperationOrder } from './operationOrder';
import { pressKeys } from './testUtils';
import type { ExpressionTerm } from './types';

const THOUSANDS_SEPARATOR = NUMBER_FORMAT.thousandsSeparator;

/** Explains the calculation the screen shows once the keys are pressed. */
const explainKeys = (keys: string) => explainOperationOrder(pressKeys(keys).expression.terms);

/** Gives what the screen shows once the keys are pressed. */
const getScreen = (keys: string): string =>
  formatDisplayNumber(getDisplayValue(pressKeys(keys).engine));

describe('explainOperationOrder', () => {
  it.each([
    { keys: '2+3*4=', result: '20', scientificResult: '14' },
    { keys: '1+2*3+4=', result: '13', scientificResult: '11' },
    { keys: '1+2*3+4*5+6=', result: '71', scientificResult: '33' },
    { keys: '100+10%*2=', result: '220', scientificResult: '120' },
    { keys: '10-4/2=', result: '3', scientificResult: '8' },
    { keys: '1-2*3~=', result: '3', scientificResult: '7' },
    // The result of a calculation starts the next one.
    { keys: '2+3*4=+1*2=', result: '42', scientificResult: '22' }
  ])('explains $keys, which shows $result', ({ keys, result, scientificResult }) => {
    expect(explainKeys(keys)).toMatchObject({ result, scientificResult });
    expect(getScreen(keys)).toBe(result);
  });

  it.each([
    '2*3+4=',
    '9-3-2=',
    '8/4*2=',
    '200+10%=',
    '50*10%+1=',
    // Both orders give the same number.
    '0+3*4=',
    '2+3*1=',
    // A repeated = shows its own operation, 20 × 4.
    '2+3*4==',
    '1/0=',
    '2+3/0=',
    '2+=',
    '2+3*=',
    '5=',
    '='
  ])('has nothing to explain after %s', keys => {
    expect(explainKeys(keys)).toBeNull();
  });

  it('gives the steps in the order the calculator does them', () => {
    expect(explainKeys('1+2*3+4=')?.steps).toEqual([
      { operation: '1 + 2', result: '3' },
      { operation: '3 × 3', result: '9' },
      { operation: '9 + 4', result: '13' }
    ]);
  });

  it('writes the numbers as the screen does', () => {
    expect(explainKeys('1.50+1250*2=')?.steps).toEqual([
      { operation: `1,50 + 1${THOUSANDS_SEPARATOR}250`, result: `1${THOUSANDS_SEPARATOR}251,5` },
      { operation: `1${THOUSANDS_SEPARATOR}251,5 × 2`, result: `2${THOUSANDS_SEPARATOR}503` }
    ]);
    expect(explainKeys('1-3*2=')?.steps[1]).toEqual({ operation: '−2 × 2', result: '−4' });
  });

  it('writes a % as it was typed, and counts the share the calculator gave it', () => {
    expect(explainKeys('100+10%*2=')?.steps).toEqual([
      { operation: '100 + 10 %', result: '110' },
      { operation: '110 × 2', result: '220' }
    ]);
    // 200 × 10 % is a tenth, not a share of the total.
    expect(explainKeys('1+200*10%=')).toMatchObject({ result: '20,1', scientificResult: '21' });
  });

  it('computes a rounded number as the engine does', () => {
    const keys = '1+1/3=';

    expect(explainKeys(keys)).toMatchObject({
      result: getScreen(keys),
      scientificResult: '1,33333333333'
    });
    // The result of 1 ÷ 3 goes on with its full value, not with the text of the screen.
    expect(explainKeys('1/3=+1*3=')).toMatchObject({
      result: '4',
      scientificResult: '3,33333333333'
    });
  });

  it('compares what the screen shows, not the values', () => {
    // The orders differ by 1e-14, which the screen cannot show beside 2.
    expect(explainKeys('0.00000001/999999+1*2=')).toBeNull();
    // The same calculation with a larger first number, which it can show.
    expect(explainKeys('0.01/999999+1*2=')).not.toBeNull();
  });

  it('writes a large result as the screen does', () => {
    const keys = '1+999999999*999999999=';

    expect(explainKeys(keys)).toMatchObject({
      result: getScreen(keys),
      scientificResult: getScreen('999999999*999999999+1=')
    });
  });

  it('gives nothing for no term, or for terms that are not a calculation', () => {
    const operator: ExpressionTerm = { type: 'operator', operator: '+' };

    expect(explainOperationOrder()).toBeNull();
    expect(explainOperationOrder([])).toBeNull();
    expect(explainOperationOrder([operator])).toBeNull();
    expect(explainOperationOrder([{ type: 'number', value: '2' }])).toBeNull();
    expect(
      explainOperationOrder([
        { type: 'number', value: 'abc' },
        operator,
        { type: 'number', value: '2' },
        { type: 'operator', operator: '*' },
        { type: 'number', value: '3' }
      ])
    ).toBeNull();
  });
});
