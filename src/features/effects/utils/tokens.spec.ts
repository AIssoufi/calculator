import { readTokenProperty } from '../testUtils';
import { parseTokenNumber, parseTokenTime, readEffectTokens } from './tokens';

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

describe('readEffectTokens', () => {
  it('reads the lives and durations that the minifier of the build writes in seconds', () => {
    const minified: Record<string, string> = { '--life-equals': '1.1s', '--dur-sweep': '.32s' };
    const tokens = readEffectTokens({ readProperty: name => minified[name] ?? '' });

    expect(tokens.lives.equals).toBe(1100);
    expect(tokens.durations.sweep).toBe(320);
  });

  it('reads the colors, lives, counts, durations and sizes of tokens.css', () => {
    const tokens = readEffectTokens({ readProperty: readTokenProperty });

    expect(tokens.colors).toEqual({
      cyan: '#2ef2ff',
      magenta: '#ff5ad4',
      amber: '#ffc83d',
      ink: '#eef1ff',
      red: '#ff4d5e',
      lime: '#9dff4a'
    });
    expect(tokens.lives).toEqual({
      digit: 520,
      function: 420,
      operator: 700,
      equals: 1100,
      dissolve: 1200,
      shards: 900,
      trail: 500
    });
    expect(tokens.counts).toEqual({
      digit: 14,
      function: 10,
      operator: 26,
      equals: 120,
      error: 44,
      trail: 28,
      clearMax: 420,
      ambient: 140,
      ambientMobile: 60,
      maxLive: 900
    });
    expect(tokens.durations).toEqual({
      sweep: 320,
      wave: 900,
      shake: 240,
      dissolveDelay: 220,
      trailDelay: 260
    });
    expect(tokens.sizes).toEqual({
      sampleStep: 3,
      trailArc: 60,
      waveRadius: 600,
      shakeDistance: 6,
      compactWidth: 600,
      shortHeight: 500,
      smallGap: 8,
      largeGap: 32,
      resultMargin: 64
    });
    expect(tokens.maxPixelRatio).toBe(2);
  });

  it('asks for each variable by its name with its leading dashes', () => {
    const readProperty = vi.fn(() => '');

    readEffectTokens({ readProperty });

    expect(readProperty).toHaveBeenCalledWith('--life-digit');
    expect(readProperty).toHaveBeenCalledWith('--neon-cyan');
    expect(readProperty).toHaveBeenCalledWith('--particle-max-dpr');
  });

  it('gives 0 and an empty color for the variables that are missing', () => {
    const tokens = readEffectTokens({ readProperty: () => '' });

    expect(tokens.colors.cyan).toBe('');
    expect(tokens.counts.digit).toBe(0);
    expect(tokens.durations.sweep).toBe(0);
    expect(tokens.maxPixelRatio).toBe(0);
  });

  it('trims the spaces around a value', () => {
    const tokens = readEffectTokens({ readProperty: () => '  #2ef2ff  ' });

    expect(tokens.colors.cyan).toBe('#2ef2ff');
  });
});
