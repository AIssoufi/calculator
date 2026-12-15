import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { PNG_SIGNATURE } from './constants.mjs';
import { readPngSize, wrapPngInIco } from './ico.mjs';

/** Length of the data of the `IHDR` chunk, which a PNG file writes before its type. */
const HEADER_CHUNK_LENGTH = 13;

/** Bytes after the size in the `IHDR` chunk: bit depth, color type and the rest, then the CRC. */
const HEADER_CHUNK_TAIL = Buffer.from([8, 6, 0, 0, 0, 0, 0, 0, 0]);

/** Stand-in for the compressed image data, which neither helper reads. */
const IMAGE_DATA = Buffer.from('image data');

/** Length of the header and of the one entry of the ICO files written here, in bytes. */
const ICO_PREFIX_BYTES = 22;

/** The beginning of a PNG file of an image of this size: its signature and its `IHDR` chunk. */
const createPng = ({ width, height, chunkType = 'IHDR' }) => {
  const lengthAndType = Buffer.alloc(8);

  lengthAndType.writeUInt32BE(HEADER_CHUNK_LENGTH, 0);
  lengthAndType.write(chunkType, 4, 'latin1');

  const size = Buffer.alloc(8);

  size.writeUInt32BE(width, 0);
  size.writeUInt32BE(height, 4);

  return Buffer.concat([
    Buffer.from(PNG_SIGNATURE),
    lengthAndType,
    size,
    HEADER_CHUNK_TAIL,
    IMAGE_DATA
  ]);
};

describe('readPngSize', () => {
  it('reads the size of a square image', () => {
    assert.deepEqual(readPngSize(createPng({ width: 32, height: 32 })), { width: 32, height: 32 });
  });

  it('keeps the width and the height apart', () => {
    assert.deepEqual(readPngSize(createPng({ width: 1200, height: 630 })), {
      width: 1200,
      height: 630
    });
  });

  it('reads a size that only the four bytes of a field hold', () => {
    assert.deepEqual(readPngSize(createPng({ width: 70_000, height: 1 })), {
      width: 70_000,
      height: 1
    });
  });

  it('reads the size from the first 24 bytes alone', () => {
    const png = createPng({ width: 16, height: 16 }).subarray(0, 24);

    assert.deepEqual(readPngSize(png), { width: 16, height: 16 });
  });

  it('refuses bytes too short to hold the size', () => {
    const png = createPng({ width: 16, height: 16 }).subarray(0, 23);

    assert.throws(() => readPngSize(png), /PNG file/);
  });

  it('refuses an empty buffer', () => {
    assert.throws(() => readPngSize(Buffer.alloc(0)), /PNG file/);
  });

  it('refuses a file of another format', () => {
    const gif = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(30)]);

    assert.throws(() => readPngSize(gif), /PNG file/);
  });

  it('refuses a PNG file whose first chunk is not IHDR', () => {
    assert.throws(
      () => readPngSize(createPng({ width: 16, height: 16, chunkType: 'IDAT' })),
      /PNG file/
    );
  });

  it('refuses a value that is not a buffer', () => {
    for (const value of [undefined, null, 'favicon.png', 32, [0x89, 0x50]]) {
      assert.throws(() => readPngSize(value), /PNG file/, String(value));
    }
  });
});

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
    const ico = wrapPngInIco(createPng({ width: 256, height: 1 }));

    assert.equal(ico.readUInt8(6), 0, 'width');
    assert.equal(ico.readUInt8(7), 1, 'height');
  });

  it('refuses an image larger than 256 pixels a side', () => {
    assert.throws(() => wrapPngInIco(createPng({ width: 257, height: 32 })), /257x32/);
    assert.throws(() => wrapPngInIco(createPng({ width: 32, height: 512 })), /32x512/);
  });

  it('refuses an image without pixels', () => {
    assert.throws(() => wrapPngInIco(createPng({ width: 0, height: 32 })), /0x32/);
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
