import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { REASONS } from '../rules.mjs';
import { findHardCodedBreakpoints, findHardCodedColors, findHardCodedValues } from './values.mjs';

const BREAKPOINTS = ['600px', '960px', '500px'];

const textsOf = values => values.map(({ text }) => text);

describe('findHardCodedColors', () => {
  for (const color of ['#fff', '#FFF8', '#05060d', '#2ef2ff1f']) {
    it(`refuses the hexadecimal color ${color}`, () => {
      assert.deepEqual(findHardCodedColors(`0 0 1px ${color}`), [
        { index: 8, text: color, reason: REASONS.color }
      ]);
    });
  }

  for (const value of ['#12345', '#1234567', '#ggg', 'a#fff', '#fff-x']) {
    it(`does not read ${value} as a color`, () => {
      assert.deepEqual(findHardCodedColors(value), []);
    });
  }

  for (const color of [
    'rgb(0 0 0 / 50%)',
    'RGBA(64, 64, 64, 0.5)',
    'hsl(var(--hue) 50% 50%)',
    'oklch(0.7 0.1 200)'
  ]) {
    it(`refuses the color function ${color}, with its arguments`, () => {
      assert.deepEqual(textsOf(findHardCodedColors(`1px solid ${color}`)), [color]);
    });
  }

  it('refuses the opening of an unclosed color function', () => {
    assert.deepEqual(textsOf(findHardCodedColors('rgb(0 0 0')), ['rgb(']);
  });

  for (const color of ['white', 'Black', 'rebeccapurple', 'tan']) {
    it(`refuses the named color ${color}`, () => {
      assert.deepEqual(textsOf(findHardCodedColors(`1px solid ${color}`)), [color]);
    });
  }

  for (const value of [
    'var(--neon-red)',
    'var(--red-soft)',
    'color-mix(in srgb, var(--ink) 50%, transparent)',
    'currentColor',
    'transparent',
    'CanvasText',
    'Highlight',
    'tan(45deg)',
    'redish'
  ]) {
    it(`accepts ${value}`, () => {
      assert.deepEqual(findHardCodedColors(value), []);
    });
  }

  for (const value of [undefined, null, 42]) {
    it(`finds nothing in ${String(value)}`, () => {
      assert.deepEqual(findHardCodedColors(value), []);
    });
  }
});

describe('findHardCodedValues', () => {
  for (const value of ['12px', '1.5rem', '3em', '.5em', '20VH', '1in', '4ch', '10cqw']) {
    it(`refuses the length ${value}`, () => {
      assert.deepEqual(findHardCodedValues({ value: `0 ${value}`, property: 'margin' }), [
        { index: 2, text: value, reason: REASONS.length }
      ]);
    });
  }

  for (const value of ['90ms', '0.2s', '1S']) {
    it(`refuses the duration ${value}`, () => {
      assert.deepEqual(textsOf(findHardCodedValues({ value: `opacity ${value}` })), [value]);
      assert.equal(findHardCodedValues({ value }).at(0)?.reason, REASONS.duration);
    });
  }

  for (const value of ['0', '0px', '-0px', '0s', '0.0em', '1px', '2px', '-1px', '-2px']) {
    it(`accepts ${value}, which the design system writes by hand`, () => {
      assert.deepEqual(findHardCodedValues({ value: `0 0 0 ${value} var(--line)` }), []);
    });
  }

  for (const value of ['3px', '-3px', '1.5px', '2rem', '1em']) {
    it(`refuses ${value}, past the hairlines and the rings of the design system`, () => {
      assert.deepEqual(textsOf(findHardCodedValues({ value })), [value]);
    });
  }

  for (const value of ['100vh', '100dvh', '100svh', '100vw', '100vmin']) {
    it(`accepts ${value}, the whole viewport`, () => {
      assert.deepEqual(findHardCodedValues({ value, property: 'min-height' }), []);
    });
  }

  for (const value of ['99vh', '101dvh', '50vw']) {
    it(`refuses ${value}, a part of the viewport`, () => {
      assert.deepEqual(textsOf(findHardCodedValues({ value, property: 'height' })), [value]);
    });
  }

  it('accepts 85vh as the max-height of a sheet only', () => {
    assert.deepEqual(findHardCodedValues({ value: '85vh', property: 'max-height' }), []);
    assert.deepEqual(findHardCodedValues({ value: '85vh', property: ' MAX-HEIGHT ' }), []);
    assert.deepEqual(textsOf(findHardCodedValues({ value: '85vh', property: 'height' })), ['85vh']);
  });

  for (const value of [
    '50%',
    'scale(.94)',
    '1.75',
    'repeat(4, 1fr)',
    'rotate(180deg)',
    'var(--space-3)',
    'calc(-1 * var(--space-3))',
    '--space-12',
    'e-2px',
    'h2px'
  ]) {
    it(`accepts ${value}, which is no length nor duration`, () => {
      assert.deepEqual(findHardCodedValues({ value }), []);
    });
  }

  it('refuses a fallback of a variable written by hand', () => {
    assert.deepEqual(textsOf(findHardCodedValues({ value: 'var(--space-3, 12px)' })), ['12px']);
  });

  it('gives every value of a shorthand, in order', () => {
    assert.deepEqual(textsOf(findHardCodedValues({ value: '#000 4px 8px rgba(0, 0, 0, 0.2)' })), [
      '#000',
      '4px',
      '8px',
      'rgba(0, 0, 0, 0.2)'
    ]);
  });

  for (const value of [undefined, null, 12]) {
    it(`finds nothing in ${String(value)}`, () => {
      assert.deepEqual(findHardCodedValues({ value }), []);
    });
  }

  for (const property of [undefined, null, 12, '']) {
    it(`allows no value of a property for the property ${String(property)}`, () => {
      assert.deepEqual(textsOf(findHardCodedValues({ value: '85vh 1px', property })), ['85vh']);
    });
  }
});

describe('findHardCodedBreakpoints', () => {
  for (const prelude of [
    '@media (max-width: 600px)',
    '@media (min-width: 960px) and (max-height: 500px)',
    '@media (width > 600PX)',
    '@media (prefers-reduced-motion: reduce)',
    '@media (forced-colors: active)',
    '@media (min-resolution: 2dppx)'
  ]) {
    it(`accepts ${prelude}`, () => {
      assert.deepEqual(findHardCodedBreakpoints({ prelude, breakpoints: BREAKPOINTS }), []);
    });
  }

  for (const [prelude, refused] of [
    ['@media (min-width: 768px)', ['768px']],
    ['@media (min-width: 601px)', ['601px']],
    ['@media (max-width: 37.5em)', ['37.5em']],
    ['@media (min-width: 2px)', ['2px']]
  ]) {
    it(`refuses ${refused.join(', ')} in ${prelude}`, () => {
      const found = findHardCodedBreakpoints({ prelude, breakpoints: BREAKPOINTS });

      assert.deepEqual(textsOf(found), refused);
      assert.equal(found[0].reason, REASONS.breakpoint);
    });
  }

  it('refuses every length when no breakpoint is given', () => {
    const prelude = '@media (max-width: 600px)';

    assert.deepEqual(textsOf(findHardCodedBreakpoints({ prelude, breakpoints: undefined })), [
      '600px'
    ]);
  });

  for (const [breakpoints, refused] of [
    [null, ['600px', '960px']],
    ['600px', ['600px', '960px']],
    [[null, 600, '960px'], ['600px']]
  ]) {
    it(`allows only the string breakpoints of ${JSON.stringify(breakpoints)}`, () => {
      const prelude = '@media (min-width: 600px) and (max-width: 960px)';

      assert.deepEqual(textsOf(findHardCodedBreakpoints({ prelude, breakpoints })), refused);
    });
  }

  it('finds nothing in a prelude that is not a string', () => {
    assert.deepEqual(findHardCodedBreakpoints({ prelude: null, breakpoints: BREAKPOINTS }), []);
  });
});
