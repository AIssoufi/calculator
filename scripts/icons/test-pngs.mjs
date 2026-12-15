// PNG files built for the tests of this folder, with their chunks written here rather than by the
// helpers under test: a bare header, and a small image whose data can be split and surrounded by
// other chunks.
import { crc32, deflateSync } from 'node:zlib';

import { PNG_SIGNATURE } from './constants.mjs';

/** Length of the data of the `IHDR` chunk. */
const HEADER_DATA_BYTES = 13;

/** Bit depth and color type of an 8-bit RGBA image, written after its size in `IHDR`. */
const BIT_DEPTH = 8;
const RGBA_COLOR_TYPE = 6;

/** Bytes of a pixel of an 8-bit RGBA image. */
const RGBA_BYTES = 4;

/** Filter type of a row written as it is, which opens each row of the image data. */
const NO_FILTER = 0;

/** Fastest level of zlib, as Chromium compresses its screenshots. */
const FAST_LEVEL = 1;

/** Steps of the pattern of the pixels, so that each pixel differs from its neighbours. */
const PATTERN_STEP_X = 7;
const PATTERN_STEP_Y = 13;
const BYTE_VALUES = 256;

/**
 * Writes a chunk: the length of its data, its type, its data and the CRC of its type and data.
 *
 * @param {object} params
 * @param {string} params.type Four-letter type of the chunk.
 * @param {Buffer} [params.data] Data of the chunk; none by default.
 * @returns {Buffer} The bytes of the chunk.
 */
export const createChunk = ({ type, data = Buffer.alloc(0) }) => {
  const typeAndData = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const length = Buffer.alloc(4);
  const crc = Buffer.alloc(4);

  length.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(typeAndData));

  return Buffer.concat([length, typeAndData, crc]);
};

/**
 * The signature of a PNG file and its first chunk, an `IHDR` of an RGBA image of this size, or a
 * chunk of another type in its place.
 *
 * @param {object} params
 * @param {number} params.width Width of the image, in pixels.
 * @param {number} params.height Height of the image, in pixels.
 * @param {string} [params.chunkType] Type of the first chunk; `IHDR` by default.
 * @returns {Buffer} The beginning of the PNG file.
 */
export const createPngHeader = ({ width, height, chunkType = 'IHDR' }) => {
  const data = Buffer.alloc(HEADER_DATA_BYTES);

  data.writeUInt32BE(width, 0);
  data.writeUInt32BE(height, 4);
  data.writeUInt8(BIT_DEPTH, 8);
  data.writeUInt8(RGBA_COLOR_TYPE, 9);

  return Buffer.concat([Buffer.from(PNG_SIGNATURE), createChunk({ type: chunkType, data })]);
};

/**
 * The filtered rows of an RGBA image of this size, as its `IDAT` chunks compress them: each row
 * opens with its filter type, then its pixels, each one different from its neighbours.
 *
 * @param {object} params
 * @param {number} params.width Width of the image, in pixels.
 * @param {number} params.height Height of the image, in pixels.
 * @returns {Buffer} The rows.
 */
export const createFilteredRows = ({ width, height }) => {
  const rowBytes = 1 + width * RGBA_BYTES;
  const rows = Buffer.alloc(rowBytes * height);

  for (let y = 0; y < height; y += 1) {
    rows.writeUInt8(NO_FILTER, y * rowBytes);

    for (let index = 1; index < rowBytes; index += 1) {
      rows.writeUInt8(
        (index * PATTERN_STEP_X + y * PATTERN_STEP_Y) % BYTE_VALUES,
        y * rowBytes + index
      );
    }
  }

  return rows;
};

/**
 * A whole PNG file of a small RGBA image, its data compressed fast as Chromium does and split into
 * several `IDAT` chunks if asked, with other chunks before and after them.
 *
 * @param {object} params
 * @param {number} params.width Width of the image, in pixels.
 * @param {number} params.height Height of the image, in pixels.
 * @param {number} [params.imageDataChunkCount] Number of `IDAT` chunks; 1 by default.
 * @param {Buffer[]} [params.chunksBefore] Chunks between `IHDR` and the image data.
 * @param {Buffer[]} [params.chunksAfter] Chunks between the image data and `IEND`.
 * @returns {Buffer} The PNG file.
 */
export const createPng = ({
  width,
  height,
  imageDataChunkCount = 1,
  chunksBefore = [],
  chunksAfter = []
}) => {
  const compressed = deflateSync(createFilteredRows({ width, height }), { level: FAST_LEVEL });
  const partBytes = Math.ceil(compressed.length / imageDataChunkCount);
  const imageDataChunks = Array.from({ length: imageDataChunkCount }, (_, index) =>
    createChunk({
      type: 'IDAT',
      data: compressed.subarray(index * partBytes, (index + 1) * partBytes)
    })
  );

  return Buffer.concat([
    createPngHeader({ width, height }),
    ...chunksBefore,
    ...imageDataChunks,
    ...chunksAfter,
    createChunk({ type: 'IEND' })
  ]);
};

/**
 * Splits a PNG file into its chunks, apart from the helpers under test, and checks the CRC of
 * each one.
 *
 * @param {Buffer} png The bytes of a PNG file.
 * @returns {{ type: string, data: Buffer, isCrcValid: boolean }[]} Its chunks, in their order.
 */
export const readChunks = png => {
  const chunks = [];
  let offset = PNG_SIGNATURE.length;

  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const typeAndData = png.subarray(offset + 4, offset + 8 + length);

    chunks.push({
      type: typeAndData.toString('latin1', 0, 4),
      data: typeAndData.subarray(4),
      isCrcValid: png.readUInt32BE(offset + 8 + length) === crc32(typeAndData)
    });
    offset += 12 + length;
  }

  return chunks;
};
