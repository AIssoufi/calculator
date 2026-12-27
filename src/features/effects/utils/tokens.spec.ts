import { parseTokenNumber, parseTokenTime } from './tokens';

describe('parseTokenNumber', () => {
  it.each([
    ['520ms', 520],
    ['60px', 60],
    ['0.4', 0.4],
    [' 14 ', 14],
    ['-6', -6]
  ])('reads %j as %d', (value, expected) => {
    expect(parseTokenNumber(value)).toBe(expected);
  });

  it.each([[''], ['auto'], [undefined], [null], [{}], ['Infinity'], [Number.NaN]])(
    'reads %j as 0',
    value => {
      expect(parseTokenNumber(value)).toBe(0);
    }
  );
});

describe('parseTokenTime', () => {
  it.each([
    ['520ms', 520],
    ['.52s', 520],
    ['1.1s', 1100],
    ['2s', 2000],
    [' 0.9S ', 900],
    ['90MS', 90],
    ['260', 260],
    ['0', 0]
  ])('reads %j as %d ms', (value, expected) => {
    expect(parseTokenTime(value)).toBe(expected);
  });

  it.each([[''], ['auto'], ['s'], ['ms'], [undefined], [null], [Number.NaN]])(
    'reads %j as 0',
    value => {
      expect(parseTokenTime(value)).toBe(0);
    }
  );
});
