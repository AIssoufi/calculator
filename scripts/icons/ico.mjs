// Writes an ICO file that holds one PNG image, as every browser and Windows Vista and later read
// it, with no dependency: the header of the file, the entry of the image, then the PNG file as it
// is. ICO format: https://learn.microsoft.com/previous-versions/ms997538(v=msdn.10)
import {
  ICO_BITS_PER_PIXEL,
  ICO_COLOR_PLANES,
  ICO_ENTRY_BYTES,
  ICO_HEADER_BYTES,
  ICO_IMAGE_COUNT,
  ICO_MAX_SIZE,
  ICO_NO_PALETTE,
  ICO_RESERVED,
  ICO_TYPE_ICON,
  PNG_CHUNK_TYPE_BYTES,
  PNG_HEADER_CHUNK_TYPE,
  PNG_HEADER_CHUNK_TYPE_OFFSET,
  PNG_HEIGHT_OFFSET,
  PNG_SIGNATURE,
  PNG_SIZE_END,
  PNG_WIDTH_OFFSET
} from './constants.mjs';

/**
 * @typedef {object} ImageSize
 * @property {number} width Width of the image, in pixels.
 * @property {number} height Height of the image, in pixels.
 */

/** Whether a buffer opens with the signature of a PNG file and holds its size. */
const isPngWithSize = bytes => {
  const isLongEnough = bytes.length >= PNG_SIZE_END;
  const hasSignature = PNG_SIGNATURE.every((byte, index) => bytes[index] === byte);
  const headerChunkTypeEnd = PNG_HEADER_CHUNK_TYPE_OFFSET + PNG_CHUNK_TYPE_BYTES;
  const firstChunkType = bytes.toString('latin1', PNG_HEADER_CHUNK_TYPE_OFFSET, headerChunkTypeEnd);

  return isLongEnough && hasSignature && firstChunkType === PNG_HEADER_CHUNK_TYPE;
};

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
  if (!Buffer.isBuffer(png) || !isPngWithSize(png)) {
    throw new Error('readPngSize needs the bytes of a PNG file');
  }

  return { width: png.readUInt32BE(PNG_WIDTH_OFFSET), height: png.readUInt32BE(PNG_HEIGHT_OFFSET) };
};

/** Whether a side of an image fits in an ICO file, from 1 to 256 pixels. */
const fitsInIco = side => side >= 1 && side <= ICO_MAX_SIZE;

/** The byte of an entry that gives a side of its image: 256 pixels, which no byte holds, is 0. */
const toIcoSizeByte = side => side % ICO_MAX_SIZE;

/**
 * Wraps a PNG image in an ICO file of one image, the format of `/favicon.ico`.
 *
 * @param {Buffer} png The bytes of a PNG file, from 1 to 256 pixels a side.
 * @returns {Buffer} The bytes of the ICO file, which ends with the PNG file as it is.
 * @throws {Error} When the bytes are not a PNG file, or the image is larger than 256 pixels.
 * @example
 *   wrapPngInIco(favicon32Png); // <Buffer 00 00 01 00 01 00 20 20 00 00 01 00 20 00 …>
 */
export const wrapPngInIco = png => {
  const { width, height } = readPngSize(png);

  const isIcoSize = fitsInIco(width) && fitsInIco(height);

  if (!isIcoSize) {
    throw new Error(
      `An ICO image is at most ${ICO_MAX_SIZE} pixels a side, not ${width}x${height}`
    );
  }

  const header = Buffer.alloc(ICO_HEADER_BYTES + ICO_ENTRY_BYTES);
  // Each write gives back the offset that follows it: the fields are written one after another.
  // The header of the file: a reserved zero, its type and its number of images.
  let offset = header.writeUInt16LE(ICO_RESERVED, 0);

  offset = header.writeUInt16LE(ICO_TYPE_ICON, offset);
  offset = header.writeUInt16LE(ICO_IMAGE_COUNT, offset);
  // The entry of the image: its size, its palette and a reserved zero, its color planes and the
  // bits of each pixel, then the length of the PNG file and where it starts, after this entry.
  offset = header.writeUInt8(toIcoSizeByte(width), offset);
  offset = header.writeUInt8(toIcoSizeByte(height), offset);
  offset = header.writeUInt8(ICO_NO_PALETTE, offset);
  offset = header.writeUInt8(ICO_RESERVED, offset);
  offset = header.writeUInt16LE(ICO_COLOR_PLANES, offset);
  offset = header.writeUInt16LE(ICO_BITS_PER_PIXEL, offset);
  offset = header.writeUInt32LE(png.length, offset);
  header.writeUInt32LE(header.length, offset);

  return Buffer.concat([header, png]);
};
