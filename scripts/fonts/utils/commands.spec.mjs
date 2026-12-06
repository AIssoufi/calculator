import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildInstancerArgs, buildSubsetArgs } from './commands.mjs';

describe('buildInstancerArgs', () => {
  it('limits the axes of the source and writes the output', () => {
    assert.deepEqual(
      buildInstancerArgs({
        sourcePath: 'Sora[wght].ttf',
        axes: 'wght=400:600',
        outputPath: 'sora.ttf'
      }),
      ['varLib.instancer', 'Sora[wght].ttf', 'wght=400:600', '--output', 'sora.ttf']
    );
  });

  it('passes each limit of several axes apart', () => {
    const args = buildInstancerArgs({
      sourcePath: 'font.ttf',
      axes: ' wght=400  wdth=100 ',
      outputPath: 'out.ttf'
    });

    assert.deepEqual(args.slice(2, 4), ['wght=400', 'wdth=100']);
  });

  for (const axes of ['', '   ', undefined, null]) {
    it(`refuses the axis limits ${JSON.stringify(axes)}`, () => {
      assert.throws(
        () => buildInstancerArgs({ sourcePath: 'font.ttf', axes, outputPath: 'out.ttf' }),
        /No axis limits to apply to font\.ttf/
      );
    });
  }
});

describe('buildSubsetArgs', () => {
  const args = buildSubsetArgs({
    fontPath: 'font.ttf',
    codePoints: [0x21, 0x20, 0x2212],
    outputPath: 'font.woff2'
  });

  it('cuts the font to the code points, written as ranges', () => {
    assert.deepEqual(args.slice(0, 3), ['subset', 'font.ttf', '--unicodes=U+0020-0021,U+2212']);
  });

  it('writes a woff2 file with the tabular figures and every name record', () => {
    assert.ok(args.includes('--flavor=woff2'));
    assert.ok(args.includes('--layout-features+=tnum'));
    assert.ok(args.includes('--name-IDs=*'));
    assert.equal(args.at(-1), '--output-file=font.woff2');
  });

  for (const codePoints of [[], undefined, null]) {
    it(`refuses the code points ${JSON.stringify(codePoints)}`, () => {
      assert.throws(
        () => buildSubsetArgs({ fontPath: 'font.ttf', codePoints, outputPath: 'out.woff2' }),
        /No character to keep in font\.ttf/
      );
    });
  }

  it('refuses a value that is not a code point', () => {
    assert.throws(
      () => buildSubsetArgs({ fontPath: 'font.ttf', codePoints: [-1], outputPath: 'out.woff2' }),
      RangeError
    );
  });
});
