// Reads the characters that the `cmap` table of a font maps to a glyph, from its Unicode subtables
// of formats 4 and 12. Specification: https://learn.microsoft.com/typography/opentype/spec/cmap
import {
  CMAP_HEADER_SIZE,
  CMAP_RECORD_COUNT_OFFSET,
  CMAP_RECORD_SIZE,
  DELTA_ONLY_RANGE_OFFSET,
  END_CODES_OFFSET,
  GLYPH_ID_SIZE,
  GLYPH_INDEX_MASK,
  GROUP_COUNT_OFFSET,
  GROUP_END_CODE_OFFSET,
  GROUP_FORMAT,
  GROUP_SIZE,
  GROUP_START_GLYPH_OFFSET,
  GROUPS_OFFSET,
  LAST_SEGMENT_END,
  MAX_CODE_POINT,
  MISSING_GLYPH,
  RECORD_ENCODING_OFFSET,
  RECORD_PLATFORM_OFFSET,
  RECORD_SUBTABLE_OFFSET,
  RESERVED_PAD_SIZE,
  SEGMENT_COUNT_X2_OFFSET,
  SEGMENT_FIELD_SIZE,
  SEGMENT_FORMAT,
  UNICODE_PLATFORM,
  WINDOWS_PLATFORM,
  WINDOWS_UNICODE_ENCODINGS
} from './constants.mjs';

/**
 * Tells whether a `cmap` encoding record maps Unicode code points.
 *
 * @param {{ platformId: number, encodingId: number }} params - Platform and encoding of the record.
 */
const isUnicodeRecord = ({ platformId, encodingId }) => {
  const isWindowsUnicode =
    platformId === WINDOWS_PLATFORM && WINDOWS_UNICODE_ENCODINGS.includes(encodingId);

  return platformId === UNICODE_PLATFORM || isWindowsUnicode;
};

/**
 * Adds the code points that a format 4 subtable maps to a glyph, by segments of consecutive code
 * points.
 *
 * @param {{ table: Buffer, offset: number, codePoints: Set<number> }} params - The `cmap` table,
 * the position of the subtable in it, and the set to fill.
 */
const addSegmentCodePoints = ({ table, offset, codePoints }) => {
  const segmentCount = table.readUInt16BE(offset + SEGMENT_COUNT_X2_OFFSET) / SEGMENT_FIELD_SIZE;
  const segmentArraySize = segmentCount * SEGMENT_FIELD_SIZE;
  const endCodesOffset = offset + END_CODES_OFFSET;
  const startCodesOffset = endCodesOffset + segmentArraySize + RESERVED_PAD_SIZE;
  const deltasOffset = startCodesOffset + segmentArraySize;
  const rangeOffsetsOffset = deltasOffset + segmentArraySize;

  for (let segment = 0; segment < segmentCount; segment += 1) {
    const fieldOffset = segment * SEGMENT_FIELD_SIZE;
    const endCode = table.readUInt16BE(endCodesOffset + fieldOffset);
    const startCode = table.readUInt16BE(startCodesOffset + fieldOffset);
    const delta = table.readInt16BE(deltasOffset + fieldOffset);
    const rangeOffsetPosition = rangeOffsetsOffset + fieldOffset;
    const rangeOffset = table.readUInt16BE(rangeOffsetPosition);
    const usesDeltaOnly = rangeOffset === DELTA_ONLY_RANGE_OFFSET;

    for (let codePoint = startCode; codePoint <= endCode; codePoint += 1) {
      if (codePoint === LAST_SEGMENT_END) {
        continue;
      }

      const glyphArrayPosition =
        rangeOffsetPosition + rangeOffset + (codePoint - startCode) * GLYPH_ID_SIZE;
      const glyphFromArray = usesDeltaOnly ? codePoint : table.readUInt16BE(glyphArrayPosition);
      const isInGlyphArray = usesDeltaOnly || glyphFromArray !== MISSING_GLYPH;
      const glyph = (glyphFromArray + delta) & GLYPH_INDEX_MASK;
      const isMapped = isInGlyphArray && glyph !== MISSING_GLYPH;

      if (isMapped) {
        codePoints.add(codePoint);
      }
    }
  }
};

/**
 * Adds the code points that a format 12 subtable maps to a glyph, by groups of consecutive code
 * points and glyphs.
 *
 * @param {{ table: Buffer, offset: number, codePoints: Set<number> }} params - The `cmap` table,
 * the position of the subtable in it, and the set to fill.
 */
const addGroupCodePoints = ({ table, offset, codePoints }) => {
  const groupCount = table.readUInt32BE(offset + GROUP_COUNT_OFFSET);

  for (let group = 0; group < groupCount; group += 1) {
    const groupOffset = offset + GROUPS_OFFSET + group * GROUP_SIZE;
    const startCode = table.readUInt32BE(groupOffset);
    const endCode = Math.min(
      table.readUInt32BE(groupOffset + GROUP_END_CODE_OFFSET),
      MAX_CODE_POINT
    );
    const startGlyph = table.readUInt32BE(groupOffset + GROUP_START_GLYPH_OFFSET);

    for (let codePoint = startCode; codePoint <= endCode; codePoint += 1) {
      const glyph = startGlyph + codePoint - startCode;

      if (glyph !== MISSING_GLYPH) {
        codePoints.add(codePoint);
      }
    }
  }
};

/**
 * Reads the Unicode code points that a `cmap` table maps to a glyph other than the missing one,
 * from its subtables of formats 4 and 12. Other subtables, and those of other encodings, are
 * skipped.
 *
 * @param {Buffer} table - Data of the `cmap` table.
 * @returns {Set<number>} The code points that the font can draw.
 * @throws {RangeError} When the table is cut short.
 */
export const readCmapCodePoints = table => {
  const recordCount = table.readUInt16BE(CMAP_RECORD_COUNT_OFFSET);
  /** @type {Set<number>} */
  const codePoints = new Set();

  for (let record = 0; record < recordCount; record += 1) {
    const recordOffset = CMAP_HEADER_SIZE + record * CMAP_RECORD_SIZE;
    const platformId = table.readUInt16BE(recordOffset + RECORD_PLATFORM_OFFSET);
    const encodingId = table.readUInt16BE(recordOffset + RECORD_ENCODING_OFFSET);
    const offset = table.readUInt32BE(recordOffset + RECORD_SUBTABLE_OFFSET);

    if (!isUnicodeRecord({ platformId, encodingId })) {
      continue;
    }

    const format = table.readUInt16BE(offset);

    if (format === SEGMENT_FORMAT) {
      addSegmentCodePoints({ table, offset, codePoints });
    } else if (format === GROUP_FORMAT) {
      addGroupCodePoints({ table, offset, codePoints });
    }
  }

  return codePoints;
};
