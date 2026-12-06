// Reads the characters that a WOFF2 font file maps to a glyph, with the Brotli decoder of Node.js
// and no dependency: the header and the table directory of the file, then its `cmap` table, which
// WOFF2 never transforms. Specification: https://www.w3.org/TR/WOFF2/
import { brotliDecompressSync } from 'node:zlib';
import { readCmapCodePoints } from './cmap.mjs';
import {
  ARBITRARY_TAG_INDEX,
  BASE128_CONTINUATION_BIT,
  BASE128_FACTOR,
  BASE128_MAX_BEFORE_SHIFT,
  BASE128_MAX_BYTES,
  BASE128_VALUE_BITS,
  CMAP_TAG,
  COLLECTION_FLAVOR,
  COMPRESSED_SIZE_OFFSET,
  FLAGS_SIZE,
  FLAVOR_OFFSET,
  GLYPH_TABLES,
  GLYPH_TABLES_NULL_TRANSFORM,
  HEADER_SIZE,
  KNOWN_TAGS,
  NULL_TRANSFORM,
  SIGNATURE_OFFSET,
  TABLE_COUNT_OFFSET,
  TAG_ENCODING,
  TAG_INDEX_MASK,
  TAG_SIZE,
  TRANSFORM_VERSION_SHIFT,
  WOFF2_SIGNATURE
} from './constants.mjs';

/**
 * An entry of the table directory of a WOFF2 file.
 *
 * @typedef {object} TableEntry
 * @property {string} tag - Tag of the table, such as `cmap`.
 * @property {number} length - Length of the table in the font data, transformed when it is.
 */

/**
 * Reads an unsigned number of up to 32 bits written in 1 to 5 bytes of 7 bits, high bits first.
 *
 * @param {{ data: Buffer, offset: number }} params - Bytes and position of the number.
 * @returns {{ value: number, size: number }} Its value and the number of bytes it takes.
 * @throws {RangeError} On a leading zero byte, a value past 32 bits, more than 5 bytes or a
 * number cut by the end of the data.
 */
export const readUIntBase128 = ({ data, offset }) => {
  let value = 0;

  for (let index = 0; index < BASE128_MAX_BYTES; index += 1) {
    const byte = data[offset + index];

    if (byte === undefined) {
      throw new RangeError('The WOFF2 data ends inside a UIntBase128 number');
    }

    const isLeadingZero = index === 0 && byte === BASE128_CONTINUATION_BIT;

    if (isLeadingZero) {
      throw new RangeError('A UIntBase128 number of the WOFF2 data starts with a zero byte');
    }

    if (value > BASE128_MAX_BEFORE_SHIFT) {
      throw new RangeError('A UIntBase128 number of the WOFF2 data passes 32 bits');
    }

    value = value * BASE128_FACTOR + (byte & BASE128_VALUE_BITS);

    const isLastByte = (byte & BASE128_CONTINUATION_BIT) === 0;

    if (isLastByte) {
      return { value, size: index + 1 };
    }
  }

  throw new RangeError(
    `A UIntBase128 number of the WOFF2 data is longer than ${BASE128_MAX_BYTES} bytes`
  );
};

/**
 * Tells whether the data of a table is stored transformed, so that its directory entry gives the
 * transformed length.
 *
 * @param {{ tag: string, transformVersion: number }} params - Tag of the table and transformation
 * version of its directory entry.
 */
const isTransformed = ({ tag, transformVersion }) =>
  GLYPH_TABLES.includes(tag)
    ? transformVersion !== GLYPH_TABLES_NULL_TRANSFORM
    : transformVersion !== NULL_TRANSFORM;

/**
 * Checks that data is a WOFF2 file of a single font, which the reader can read.
 *
 * @param {unknown} data - Content of the file.
 * @throws {Error} When the data is not a WOFF2 font, or is a font collection.
 */
const checkWoff2Header = data => {
  const hasHeader = Buffer.isBuffer(data) && data.length >= HEADER_SIZE;
  const isWoff2 = hasHeader && data.readUInt32BE(SIGNATURE_OFFSET) === WOFF2_SIGNATURE;

  if (!isWoff2) {
    throw new Error('The data is not a WOFF2 font: it does not start with wOF2');
  }

  if (data.readUInt32BE(FLAVOR_OFFSET) === COLLECTION_FLAVOR) {
    throw new Error('The WOFF2 data holds a font collection, which this reader does not read');
  }
};

/**
 * Reads the table directory of a WOFF2 file, which follows its header.
 *
 * @param {Buffer} data - Content of the file, with a valid header.
 * @returns {{ entries: TableEntry[], end: number }} The entries in the order of the font data,
 * and the position where the directory ends.
 * @throws {RangeError} When the directory is cut short.
 */
const readTableDirectory = data => {
  const tableCount = data.readUInt16BE(TABLE_COUNT_OFFSET);
  /** @type {TableEntry[]} */
  const entries = [];
  let offset = HEADER_SIZE;

  for (let index = 0; index < tableCount; index += 1) {
    const flags = data.readUInt8(offset);
    const tagIndex = flags & TAG_INDEX_MASK;
    const transformVersion = flags >> TRANSFORM_VERSION_SHIFT;
    const hasArbitraryTag = tagIndex === ARBITRARY_TAG_INDEX;

    offset += FLAGS_SIZE;

    const tag = hasArbitraryTag
      ? data.toString(TAG_ENCODING, offset, offset + TAG_SIZE)
      : KNOWN_TAGS[tagIndex];

    if (hasArbitraryTag) {
      offset += TAG_SIZE;
    }

    const originalLength = readUIntBase128({ data, offset });

    offset += originalLength.size;

    if (!isTransformed({ tag, transformVersion })) {
      entries.push({ tag, length: originalLength.value });
      continue;
    }

    const transformedLength = readUIntBase128({ data, offset });

    offset += transformedLength.size;
    entries.push({ tag, length: transformedLength.value });
  }

  return { entries, end: offset };
};

/**
 * Cuts the decompressed font data of a WOFF2 file into its tables, which follow each other
 * without padding.
 *
 * @param {{ fontData: Buffer, entries: TableEntry[] }} params - The font data and the entries of
 * the table directory.
 * @returns {Map<string, Buffer>} The data of each table by tag.
 * @throws {RangeError} When the font data ends inside a table.
 */
const cutTables = ({ fontData, entries }) => {
  const tables = new Map();
  let tableOffset = 0;

  for (const { tag, length } of entries) {
    const tableEnd = tableOffset + length;

    if (tableEnd > fontData.length) {
      throw new RangeError(`The font data of the WOFF2 file ends inside its ${tag} table`);
    }

    tables.set(tag, fontData.subarray(tableOffset, tableEnd));
    tableOffset = tableEnd;
  }

  return tables;
};

/**
 * Reads the tables of a WOFF2 file, from its directory and its decompressed font data.
 *
 * @param {Buffer} data - Content of the file.
 * @returns {Map<string, Buffer>} The data of each table by tag, as stored: a transformed table,
 * such as `glyf`, is not rebuilt.
 * @throws {Error} When the data is not a WOFF2 font, is a font collection, or is cut short.
 */
export const readWoff2Tables = data => {
  checkWoff2Header(data);

  const { entries, end } = readTableDirectory(data);
  const compressedEnd = end + data.readUInt32BE(COMPRESSED_SIZE_OFFSET);

  if (compressedEnd > data.length) {
    throw new RangeError('The WOFF2 data ends before the end of its compressed font data');
  }

  const fontData = brotliDecompressSync(data.subarray(end, compressedEnd));

  return cutTables({ fontData, entries });
};

/**
 * Reads the Unicode code points that a WOFF2 font maps to a glyph.
 *
 * @param {Buffer} data - Content of the file.
 * @returns {Set<number>} The code points that the font can draw.
 * @throws {Error} When the data is not a WOFF2 font, holds a collection or no `cmap` table, or is
 * cut short.
 * @example
 * readWoff2CodePoints(readFileSync('public/fonts/sora/sora-400-600.woff2')).has(0xd7); // true
 */
export const readWoff2CodePoints = data => {
  const cmap = readWoff2Tables(data).get(CMAP_TAG);

  if (!cmap) {
    throw new Error('The WOFF2 font has no cmap table');
  }

  return readCmapCodePoints(cmap);
};
