// Reads and rewrites PNG files with the zlib of Node.js and no dependency: the size of an image,
// and a lossless recompression of its data at the best level of zlib, since Chromium writes its
// screenshots with a fast one. Specification: https://www.w3.org/TR/png-3/
import { constants, crc32, deflateSync, inflateSync } from 'node:zlib';
import {
  PNG_CHUNK_CRC_BYTES,
  PNG_CHUNK_LENGTH_BYTES,
  PNG_CHUNK_TYPE_BYTES,
  PNG_HEADER_CHUNK_TYPE,
  PNG_HEADER_CHUNK_TYPE_OFFSET,
  PNG_HEIGHT_OFFSET,
  PNG_IMAGE_DATA_CHUNK_TYPE,
  PNG_SIGNATURE,
  PNG_SIZE_END,
  PNG_WIDTH_OFFSET
} from './constants.mjs';

/**
 * @typedef {object} ImageSize
 * @property {number} width Width of the image, in pixels.
 * @property {number} height Height of the image, in pixels.
 */

/**
 * @typedef {object} PngChunk
 * @property {string} type Four-letter type of the chunk, such as `IHDR` or `IDAT`.
 * @property {Buffer} data Data of the chunk, without its length, its type and its CRC.
 */

/** Length of the length and the type that open each chunk, in bytes. */
const CHUNK_HEAD_BYTES = PNG_CHUNK_LENGTH_BYTES + PNG_CHUNK_TYPE_BYTES;

/** Whether a value is a buffer that opens with the signature of a PNG file and holds its size. */
const isPngWithSize = bytes => {
  if (!Buffer.isBuffer(bytes)) {
    return false;
  }

  const isLongEnough = bytes.length >= PNG_SIZE_END;
  const hasSignature = PNG_SIGNATURE.every((byte, index) => bytes[index] === byte);
  const headerChunkTypeEnd = PNG_HEADER_CHUNK_TYPE_OFFSET + PNG_CHUNK_TYPE_BYTES;
  const firstChunkType = bytes.toString('latin1', PNG_HEADER_CHUNK_TYPE_OFFSET, headerChunkTypeEnd);

  return isLongEnough && hasSignature && firstChunkType === PNG_HEADER_CHUNK_TYPE;
};

/** Refuses a value that is not the bytes of a PNG file, for the helper that names it. */
const assertPng = ({ value, helperName }) => {
  if (!isPngWithSize(value)) {
    throw new Error(`${helperName} needs the bytes of a PNG file`);
  }
};

/** Whether a chunk holds part of the compressed data of the image. */
const isImageDataChunk = chunk => chunk.type === PNG_IMAGE_DATA_CHUNK_TYPE;

/**
 * Reads the size of a PNG image from its first chunk, without decoding it.
 *
 * @param {Buffer} png The bytes of a PNG file.
 * @returns {ImageSize} The size of the image.
 * @throws {Error} When the bytes are not a PNG file, or too short to hold its size.
 * @example
 *   readPngSize(await readFile('public/icon-192.png')); // { width: 192, height: 192 }
 */
export const readPngSize = png => {
  assertPng({ value: png, helperName: 'readPngSize' });

  return { width: png.readUInt32BE(PNG_WIDTH_OFFSET), height: png.readUInt32BE(PNG_HEIGHT_OFFSET) };
};

/** The error of a PNG file that ends inside a chunk, its head or its data. */
const createCutChunkError = png =>
  new Error(`The PNG file ends inside a chunk, at byte ${png.length}`);

/**
 * Splits a PNG file into its chunks, in their order, after its signature.
 *
 * @param {Buffer} png The bytes of a PNG file.
 * @returns {PngChunk[]} Its chunks.
 * @throws {Error} When a chunk goes past the end of the file.
 */
const readPngChunks = png => {
  const chunks = [];
  let offset = PNG_SIGNATURE.length;

  while (offset < png.length) {
    const dataStart = offset + CHUNK_HEAD_BYTES;

    if (dataStart > png.length) {
      throw createCutChunkError(png);
    }

    const dataEnd = dataStart + png.readUInt32BE(offset);
    const chunkEnd = dataEnd + PNG_CHUNK_CRC_BYTES;

    if (chunkEnd > png.length) {
      throw createCutChunkError(png);
    }

    chunks.push({
      type: png.toString('latin1', offset + PNG_CHUNK_LENGTH_BYTES, dataStart),
      data: png.subarray(dataStart, dataEnd)
    });
    offset = chunkEnd;
  }

  return chunks;
};

/**
 * Writes a chunk of a PNG file: the length of its data, its type, its data, then the CRC of its
 * type and data.
 *
 * @param {PngChunk} chunk The chunk.
 * @returns {Buffer} Its bytes.
 */
const writePngChunk = ({ type, data }) => {
  const typeAndData = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const length = Buffer.alloc(PNG_CHUNK_LENGTH_BYTES);
  const crc = Buffer.alloc(PNG_CHUNK_CRC_BYTES);

  length.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(typeAndData));

  return Buffer.concat([length, typeAndData, crc]);
};

/**
 * Compresses the data of a PNG image again, at the best level of zlib, into one `IDAT` chunk.
 * The header and the filtered rows of the image stay as they are, so it shows the same pixels;
 * the other chunks keep their order. The same image always gives the same bytes.
 *
 * @param {Buffer} png The bytes of a PNG file.
 * @returns {Buffer} The bytes of the recompressed PNG file.
 * @throws {Error} When the bytes are not a PNG file, a chunk is cut, the file holds no image data,
 * or its data is not a zlib stream.
 * @example
 *   recompressPng(await page.screenshot()); // a PNG of the same pixels, about a fifth lighter
 */
export const recompressPng = png => {
  assertPng({ value: png, helperName: 'recompressPng' });

  const chunks = readPngChunks(png);
  const firstImageDataIndex = chunks.findIndex(isImageDataChunk);

  if (firstImageDataIndex === -1) {
    throw new Error('The PNG file holds no image data');
  }

  const filteredRows = inflateSync(Buffer.concat(chunks.filter(isImageDataChunk).map(c => c.data)));
  const imageData = {
    type: PNG_IMAGE_DATA_CHUNK_TYPE,
    data: deflateSync(filteredRows, { level: constants.Z_BEST_COMPRESSION })
  };
  const chunksBefore = chunks.slice(0, firstImageDataIndex);
  const chunksAfter = chunks.slice(firstImageDataIndex).filter(chunk => !isImageDataChunk(chunk));

  return Buffer.concat([
    Buffer.from(PNG_SIGNATURE),
    ...[...chunksBefore, imageData, ...chunksAfter].map(writePngChunk)
  ]);
};
