import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { wrapPngInIco } from './ico.mjs';
import { createPng, createPngHeader } from './test-pngs.mjs';

/** Length of the header and of the one entry of the ICO files written here, in bytes. */
const ICO_PREFIX_BYTES = 22;

describe('wrapPngInIco', () => {
  it('writes the header of an icon file of one image', () => {
    const ico = wrapPngInIco(createPng({ width: 32, height: 32 }));

    assert.equal(ico.readUInt16LE(0), 0, 'reserved');
    assert.equal(ico.readUInt16LE(2), 1, 'type: icon');
    assert.equal(ico.readUInt16LE(4), 1, 'number of images');
  });

  it('writes the entry of a 32 × 32 RGBA image', () => {
    const png = createPng({ width: 32, height: 32 });
    const ico = wrapPngInIco(png);

    assert.equal(ico.readUInt8(6), 32, 'width');
    assert.equal(ico.readUInt8(7), 32, 'height');
    assert.equal(ico.readUInt8(8), 0, 'colors of the palette');
    assert.equal(ico.readUInt8(9), 0, 'reserved');
    assert.equal(ico.readUInt16LE(10), 1, 'color planes');
    assert.equal(ico.readUInt16LE(12), 32, 'bits of each pixel');
    assert.equal(ico.readUInt32LE(14), png.length, 'length of the image');
    assert.equal(ico.readUInt32LE(18), ICO_PREFIX_BYTES, 'offset of the image');
  });

  it('ends with the PNG file as it is, right after the entry', () => {
    const png = createPng({ width: 48, height: 48 });
    const ico = wrapPngInIco(png);

    assert.equal(ico.length, ICO_PREFIX_BYTES + png.length);
    assert.deepEqual(ico.subarray(ICO_PREFIX_BYTES), png);
  });

  it('writes a side of 256 pixels as 0, and a side of 1 pixel as 1', () => {
    const ico = wrapPngInIco(createPngHeader({ width: 256, height: 1 }));

    assert.equal(ico.readUInt8(6), 0, 'width');
    assert.equal(ico.readUInt8(7), 1, 'height');
  });

  it('refuses an image larger than 256 pixels a side', () => {
    assert.throws(() => wrapPngInIco(createPngHeader({ width: 257, height: 32 })), /257x32/);
    assert.throws(() => wrapPngInIco(createPngHeader({ width: 32, height: 512 })), /32x512/);
  });

  it('refuses an image without pixels', () => {
    assert.throws(() => wrapPngInIco(createPngHeader({ width: 0, height: 32 })), /0x32/);
  });

  it('refuses bytes that are not a PNG file', () => {
    assert.throws(() => wrapPngInIco(Buffer.from('not a png file at all, not at all')), /PNG/);
    assert.throws(() => wrapPngInIco(undefined), /PNG/);
  });

  it('gives the same bytes for the same image', () => {
    const png = createPng({ width: 32, height: 32 });

    assert.deepEqual(wrapPngInIco(png), wrapPngInIco(Buffer.from(png)));
  });
});
