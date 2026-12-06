import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCmapCodePoints } from './cmap.mjs';
import {
  buildCmap,
  buildGroupSubtable,
  buildSegmentSubtable,
  sortedCodePoints
} from './test-fonts.mjs';

describe('readCmapCodePoints', () => {
  it('reads the segments of a format 4 subtable mapped by a delta', () => {
    const cmap = buildCmap([
      {
        platformId: 3,
        encodingId: 1,
        data: buildSegmentSubtable([{ start: 0x20, end: 0x22, delta: 1 - 0x20 }])
      }
    ]);

    assert.deepEqual(sortedCodePoints(readCmapCodePoints(cmap)), [0x20, 0x21, 0x22]);
  });

  it('skips the code points that a format 4 subtable maps to the missing glyph', () => {
    const cmap = buildCmap([
      {
        platformId: 0,
        encodingId: 3,
        data: buildSegmentSubtable([
          { start: 0x41, end: 0x43, glyphs: [5, 0, 7] },
          { start: 0x50, end: 0x50, delta: -0x50 }
        ])
      }
    ]);

    assert.deepEqual(sortedCodePoints(readCmapCodePoints(cmap)), [0x41, 0x43]);
  });

  it('reads the groups of a format 12 subtable, without the missing glyph', () => {
    const cmap = buildCmap([
      {
        platformId: 3,
        encodingId: 10,
        data: buildGroupSubtable([
          { start: 0, end: 0, glyph: 0 },
          { start: 0x1f600, end: 0x1f601, glyph: 10 }
        ])
      }
    ]);

    assert.deepEqual(sortedCodePoints(readCmapCodePoints(cmap)), [0x1f600, 0x1f601]);
  });

  it('stops a format 12 group at the highest code point', () => {
    const cmap = buildCmap([
      {
        platformId: 3,
        encodingId: 10,
        data: buildGroupSubtable([{ start: 0x10fffe, end: 0xffffffff, glyph: 1 }])
      }
    ]);

    assert.deepEqual(sortedCodePoints(readCmapCodePoints(cmap)), [0x10fffe, 0x10ffff]);
  });

  it('joins the code points of every Unicode subtable', () => {
    const cmap = buildCmap([
      { platformId: 3, encodingId: 1, data: buildSegmentSubtable([{ start: 0x20, end: 0x20 }]) },
      {
        platformId: 3,
        encodingId: 10,
        data: buildGroupSubtable([{ start: 0xd7, end: 0xd7, glyph: 3 }])
      }
    ]);

    assert.deepEqual(sortedCodePoints(readCmapCodePoints(cmap)), [0x20, 0xd7]);
  });

  it('skips the subtables of other platforms and encodings', () => {
    const cmap = buildCmap([
      { platformId: 1, encodingId: 0, data: buildSegmentSubtable([{ start: 0x60, end: 0x60 }]) },
      { platformId: 3, encodingId: 0, data: buildSegmentSubtable([{ start: 0x61, end: 0x61 }]) }
    ]);

    assert.deepEqual(sortedCodePoints(readCmapCodePoints(cmap)), []);
  });

  it('reads nothing from a table without subtables', () => {
    assert.deepEqual(sortedCodePoints(readCmapCodePoints(buildCmap([]))), []);
  });

  it('refuses a table cut short', () => {
    const cmap = buildCmap([
      { platformId: 3, encodingId: 1, data: buildSegmentSubtable([{ start: 0x20, end: 0x20 }]) }
    ]);

    assert.throws(() => readCmapCodePoints(cmap.subarray(0, 20)), RangeError);
  });
});
