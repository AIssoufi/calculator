// Builds `cmap` tables for the tests of cmap.mjs and woff2.mjs, from short descriptions of their
// subtables, so that each test states the characters it maps. No other module imports it.

// Writes a number as an unsigned 16-bit big-endian value, wrapped as the format writes it.
export const uint16 = value => {
  const buffer = Buffer.alloc(2);

  buffer.writeUInt16BE(value & 0xffff);

  return buffer;
};

// Writes a number as an unsigned 32-bit big-endian value.
export const uint32 = value => {
  const buffer = Buffer.alloc(4);

  buffer.writeUInt32BE(value);

  return buffer;
};

// Builds a format 4 subtable. A segment maps its code points with `delta`, or through its own
// `glyphs` when given; the closing 0xFFFF segment is added.
export const buildSegmentSubtable = segments => {
  const allSegments = [...segments, { start: 0xffff, end: 0xffff, delta: 1 }];
  const segmentCount = allSegments.length;
  const glyphArray = [];
  const rangeOffsets = allSegments.map(({ glyphs }, index) => {
    if (!glyphs) {
      return 0;
    }

    const rangeOffset = (segmentCount - index + glyphArray.length) * 2;

    glyphArray.push(...glyphs);

    return rangeOffset;
  });
  const body = Buffer.concat([
    ...allSegments.map(({ end }) => uint16(end)),
    uint16(0),
    ...allSegments.map(({ start }) => uint16(start)),
    ...allSegments.map(({ delta = 0 }) => uint16(delta)),
    ...rangeOffsets.map(uint16),
    ...glyphArray.map(uint16)
  ]);
  const headerFields = [4, 14 + body.length, 0, segmentCount * 2, 0, 0, 0];

  return Buffer.concat([...headerFields.map(uint16), body]);
};

// Builds a format 12 subtable from groups of consecutive code points and glyphs.
export const buildGroupSubtable = groups =>
  Buffer.concat([
    uint16(12),
    uint16(0),
    uint32(16 + groups.length * 12),
    uint32(0),
    uint32(groups.length),
    ...groups.flatMap(({ start, end, glyph }) => [uint32(start), uint32(end), uint32(glyph)])
  ]);

// Builds a `cmap` table from its subtables, each with its platform and encoding.
export const buildCmap = subtables => {
  let offset = 4 + subtables.length * 8;
  const records = subtables.map(({ platformId, encodingId, data }) => {
    const record = Buffer.concat([uint16(platformId), uint16(encodingId), uint32(offset)]);

    offset += data.length;

    return record;
  });

  return Buffer.concat([
    uint16(0),
    uint16(subtables.length),
    ...records,
    ...subtables.map(({ data }) => data)
  ]);
};

// Sorts a set of code points, so that a test compares them as a list.
export const sortedCodePoints = codePoints =>
  [...codePoints].sort((first, second) => first - second);
