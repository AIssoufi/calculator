import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { inflateSync } from 'node:zlib';

import { readPngSize, recompressPng } from './png.mjs';
import {
  createChunk,
  createFilteredRows,
  createPng,
  createPngHeader,
  readChunks
} from './test-pngs.mjs';

/** A small image, whose fast compression the best level of zlib makes lighter. */
const IMAGE = Object.freeze({ width: 64, height: 48 });

/** Joins the data of the `IDAT` chunks of a PNG file and inflates it: its filtered rows. */
const readFilteredRows = png =>
  inflateSync(
    Buffer.concat(
      readChunks(png)
        .filter(chunk => chunk.type === 'IDAT')
        .map(chunk => chunk.data)
    )
  );

describe('readPngSize', () => {
  it('reads the size of a square image', () => {
    assert.deepEqual(readPngSize(createPngHeader({ width: 32, height: 32 })), {
      width: 32,
      height: 32
    });
  });

  it('keeps the width and the height apart', () => {
    assert.deepEqual(readPngSize(createPngHeader({ width: 1200, height: 630 })), {
      width: 1200,
      height: 630
    });
  });

  it('reads a size that only the four bytes of a field hold', () => {
    assert.deepEqual(readPngSize(createPngHeader({ width: 70_000, height: 1 })), {
      width: 70_000,
      height: 1
    });
  });

  it('reads the size of a whole file', () => {
    assert.deepEqual(readPngSize(createPng(IMAGE)), IMAGE);
  });

  it('reads the size from the first 24 bytes alone', () => {
    const png = createPngHeader({ width: 16, height: 16 }).subarray(0, 24);

    assert.deepEqual(readPngSize(png), { width: 16, height: 16 });
  });

  it('refuses bytes too short to hold the size', () => {
    const png = createPngHeader({ width: 16, height: 16 }).subarray(0, 23);

    assert.throws(() => readPngSize(png), /readPngSize needs the bytes of a PNG file/);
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
      () => readPngSize(createPngHeader({ width: 16, height: 16, chunkType: 'IDAT' })),
      /PNG file/
    );
  });

  it('refuses a value that is not a buffer', () => {
    for (const value of [undefined, null, 'favicon.png', 32, [0x89, 0x50], {}]) {
      assert.throws(() => readPngSize(value), /PNG file/, String(value));
    }
  });
});

describe('recompressPng', () => {
  it('keeps the header and the filtered rows of the image, so its pixels', () => {
    const png = createPng(IMAGE);
    const recompressed = recompressPng(png);

    assert.deepEqual(readChunks(recompressed)[0], readChunks(png)[0]);
    assert.deepEqual(readFilteredRows(recompressed), createFilteredRows(IMAGE));
  });

  it('gives a lighter file than the fast compression', () => {
    const png = createPng(IMAGE);

    assert.ok(recompressPng(png).length < png.length, `${recompressPng(png).length} bytes`);
  });

  it('writes a PNG file whose every chunk has its CRC', () => {
    const chunks = readChunks(recompressPng(createPng(IMAGE)));

    assert.deepEqual(
      chunks.map(chunk => chunk.type),
      ['IHDR', 'IDAT', 'IEND']
    );
    assert.ok(chunks.every(chunk => chunk.isCrcValid));
  });

  it('joins image data split into several chunks into one', () => {
    const recompressed = recompressPng(createPng({ ...IMAGE, imageDataChunkCount: 3 }));
    const imageDataChunks = readChunks(recompressed).filter(chunk => chunk.type === 'IDAT');

    assert.equal(imageDataChunks.length, 1);
    assert.deepEqual(readFilteredRows(recompressed), createFilteredRows(IMAGE));
  });

  it('keeps the other chunks in their order, around the image data', () => {
    const colorSpace = createChunk({ type: 'sRGB', data: Buffer.from([0]) });
    const text = createChunk({ type: 'tEXt', data: Buffer.from('Comment\0icon', 'latin1') });
    const png = createPng({
      ...IMAGE,
      imageDataChunkCount: 2,
      chunksBefore: [colorSpace],
      chunksAfter: [text]
    });
    const chunks = readChunks(recompressPng(png));

    assert.deepEqual(
      chunks.map(chunk => chunk.type),
      ['IHDR', 'sRGB', 'IDAT', 'tEXt', 'IEND']
    );
    assert.deepEqual(chunks[1].data, Buffer.from([0]));
    assert.deepEqual(chunks[3].data, Buffer.from('Comment\0icon', 'latin1'));
  });

  it('gives the same bytes at each call, and again for its own output', () => {
    const png = createPng(IMAGE);
    const recompressed = recompressPng(png);

    assert.deepEqual(recompressPng(Buffer.from(png)), recompressed);
    assert.deepEqual(recompressPng(recompressed), recompressed);
  });

  it('recompresses an image of one pixel', () => {
    const recompressed = recompressPng(createPng({ width: 1, height: 1 }));

    assert.deepEqual(readFilteredRows(recompressed), createFilteredRows({ width: 1, height: 1 }));
  });

  it('refuses a value that is not the bytes of a PNG file', () => {
    const gif = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(30)]);

    for (const value of [undefined, null, '', 'icon.png', Buffer.alloc(0), gif, [0x89]]) {
      assert.throws(
        () => recompressPng(value),
        /recompressPng needs the bytes of a PNG file/,
        String(value)
      );
    }
  });

  it('refuses a file that ends inside the data or the CRC of a chunk', () => {
    const png = createPng(IMAGE);

    for (const missingBytes of [1, 4, 13, 40]) {
      assert.throws(
        () => recompressPng(png.subarray(0, png.length - missingBytes)),
        /ends inside a chunk/,
        `${missingBytes} bytes missing`
      );
    }
  });

  it('refuses a file that ends inside the length or the type of a chunk', () => {
    const header = createPngHeader(IMAGE);

    for (const extraBytes of [1, 4, 7]) {
      const png = Buffer.concat([header, Buffer.alloc(extraBytes)]);

      assert.throws(() => recompressPng(png), /ends inside a chunk/, `${extraBytes} bytes`);
    }
  });

  it('refuses a file without image data', () => {
    const png = Buffer.concat([createPngHeader(IMAGE), createChunk({ type: 'IEND' })]);

    assert.throws(() => recompressPng(png), /holds no image data/);
  });

  it('refuses image data that is not a zlib stream', () => {
    for (const data of [Buffer.from('not a zlib stream'), Buffer.alloc(0)]) {
      const png = Buffer.concat([
        createPngHeader(IMAGE),
        createChunk({ type: 'IDAT', data }),
        createChunk({ type: 'IEND' })
      ]);

      assert.throws(() => recompressPng(png), { code: /^Z_/ }, `${data.length} bytes of data`);
    }
  });
});
