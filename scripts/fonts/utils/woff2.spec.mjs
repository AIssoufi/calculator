import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { brotliCompressSync } from 'node:zlib';
import { buildCmap, buildSegmentSubtable, sortedCodePoints } from './test-fonts.mjs';
import { readUIntBase128, readWoff2CodePoints, readWoff2Tables } from './woff2.mjs';

const WOFF2_SIGNATURE = 0x774f4632;
const TRUETYPE_FLAVOR = 0x00010000;
const COLLECTION_FLAVOR = 0x74746366;
const HEADER_SIZE = 48;
const KNOWN_TAG_INDEXES = { cmap: 0, head: 1, glyf: 10 };
const ARBITRARY_TAG_INDEX = 63;
const TRANSFORM_VERSION_SHIFT = 6;

// Writes a number as UIntBase128: 7 bits per byte, high bits first, every byte but the last with
// its high bit set.
const encodeUIntBase128 = value => {
  const bytes = [value & 0x7f];
  let rest = Math.floor(value / 0x80);

  while (rest > 0) {
    bytes.unshift((rest & 0x7f) | 0x80);
    rest = Math.floor(rest / 0x80);
  }

  return Buffer.from(bytes);
};

// Builds a WOFF2 file from tables stored as they are given; a `transformed` table gets the
// transformation version that announces a transformed length.
const buildWoff2 = ({ tables, flavor = TRUETYPE_FLAVOR, cutBytes = 0 }) => {
  const directory = Buffer.concat(
    tables.map(({ tag, data, transformed = false }) => {
      const knownIndex = KNOWN_TAG_INDEXES[tag];
      const tagIndex = knownIndex ?? ARBITRARY_TAG_INDEX;
      const transformVersion = tag === 'glyf' && !transformed ? 3 : 0;
      const flags = Buffer.from([tagIndex | (transformVersion << TRANSFORM_VERSION_SHIFT)]);
      const arbitraryTag = knownIndex === undefined ? Buffer.from(tag, 'latin1') : Buffer.alloc(0);
      const lengths = transformed
        ? [encodeUIntBase128(data.length + 100), encodeUIntBase128(data.length)]
        : [encodeUIntBase128(data.length)];

      return Buffer.concat([flags, arbitraryTag, ...lengths]);
    })
  );
  const compressed = brotliCompressSync(Buffer.concat(tables.map(({ data }) => data)));
  const header = Buffer.alloc(HEADER_SIZE);

  header.writeUInt32BE(WOFF2_SIGNATURE, 0);
  header.writeUInt32BE(flavor, 4);
  header.writeUInt32BE(HEADER_SIZE + directory.length + compressed.length, 8);
  header.writeUInt16BE(tables.length, 12);
  header.writeUInt32BE(compressed.length, 20);

  const file = Buffer.concat([header, directory, compressed]);

  return file.subarray(0, file.length - cutBytes);
};

describe('readUIntBase128', () => {
  it('reads a number of one byte', () => {
    assert.deepEqual(readUIntBase128({ data: Buffer.from([0x3f]), offset: 0 }), {
      value: 63,
      size: 1
    });
  });

  it('reads a number of several bytes from its offset', () => {
    assert.deepEqual(readUIntBase128({ data: Buffer.from([0xff, 0x81, 0x00]), offset: 1 }), {
      value: 128,
      size: 2
    });
  });

  it('reads the largest number of 32 bits in five bytes', () => {
    const data = Buffer.from([0x8f, 0xff, 0xff, 0xff, 0x7f]);

    assert.deepEqual(readUIntBase128({ data, offset: 0 }), { value: 0xffffffff, size: 5 });
  });

  it('refuses a leading zero byte', () => {
    assert.throws(
      () => readUIntBase128({ data: Buffer.from([0x80, 0x01]), offset: 0 }),
      /starts with a zero byte/
    );
  });

  it('refuses a number past 32 bits', () => {
    const data = Buffer.from([0x90, 0x80, 0x80, 0x80, 0x00]);

    assert.throws(() => readUIntBase128({ data, offset: 0 }), /passes 32 bits/);
  });

  it('refuses a number longer than five bytes', () => {
    const data = Buffer.from([0x81, 0x80, 0x80, 0x80, 0x80, 0x00]);

    assert.throws(() => readUIntBase128({ data, offset: 0 }), /longer than 5 bytes/);
  });

  it('refuses a number cut by the end of the data', () => {
    assert.throws(
      () => readUIntBase128({ data: Buffer.from([0x81]), offset: 0 }),
      /ends inside a UIntBase128 number/
    );
  });
});

describe('readWoff2Tables', () => {
  const head = Buffer.from('head table');
  const glyf = Buffer.from('transformed glyf');
  const custom = Buffer.from('custom table data');
  const cmap = buildCmap([
    { platformId: 3, encodingId: 1, data: buildSegmentSubtable([{ start: 0x41, end: 0x41 }]) }
  ]);

  it('cuts the font data into its tables, after a transformed one and an arbitrary tag', () => {
    const tables = readWoff2Tables(
      buildWoff2({
        tables: [
          { tag: 'head', data: head },
          { tag: 'glyf', data: glyf, transformed: true },
          { tag: 'Zzzz', data: custom },
          { tag: 'cmap', data: cmap }
        ]
      })
    );

    assert.deepEqual([...tables.keys()], ['head', 'glyf', 'Zzzz', 'cmap']);
    assert.deepEqual(tables.get('glyf'), glyf);
    assert.deepEqual(tables.get('Zzzz'), custom);
    assert.deepEqual(tables.get('cmap'), cmap);
  });

  it('reads the original length of a glyph table that is not transformed', () => {
    const tables = readWoff2Tables(buildWoff2({ tables: [{ tag: 'glyf', data: glyf }] }));

    assert.deepEqual(tables.get('glyf'), glyf);
  });

  for (const [name, data] of [
    ['another format', Buffer.concat([Buffer.from('wOFF'), Buffer.alloc(HEADER_SIZE)])],
    ['a header cut short', buildWoff2({ tables: [] }).subarray(0, 20)],
    ['an empty buffer', Buffer.alloc(0)],
    ['a string', 'wOF2'],
    ['undefined', undefined]
  ]) {
    it(`refuses ${name}`, () => {
      assert.throws(() => readWoff2Tables(data), /not a WOFF2 font/);
    });
  }

  it('refuses a font collection', () => {
    assert.throws(
      () => readWoff2Tables(buildWoff2({ tables: [], flavor: COLLECTION_FLAVOR })),
      /font collection/
    );
  });

  it('refuses a file that ends inside its compressed font data', () => {
    assert.throws(
      () => readWoff2Tables(buildWoff2({ tables: [{ tag: 'cmap', data: cmap }], cutBytes: 1 })),
      /ends before the end of its compressed font data/
    );
  });

  it('refuses font data that ends inside a table', () => {
    const file = buildWoff2({ tables: [{ tag: 'Zzzz', data: custom }] });
    const lengthOffset = HEADER_SIZE + 1 + 4;

    file[lengthOffset] = custom.length + 1;

    assert.throws(() => readWoff2Tables(file), /ends inside its Zzzz table/);
  });
});

describe('readWoff2CodePoints', () => {
  it('reads the code points of the cmap table', () => {
    const cmap = buildCmap([
      { platformId: 3, encodingId: 1, data: buildSegmentSubtable([{ start: 0x41, end: 0x42 }]) }
    ]);
    const file = buildWoff2({
      tables: [
        { tag: 'head', data: Buffer.from('head') },
        { tag: 'cmap', data: cmap }
      ]
    });

    assert.deepEqual(sortedCodePoints(readWoff2CodePoints(file)), [0x41, 0x42]);
  });

  it('refuses a font without a cmap table', () => {
    const file = buildWoff2({ tables: [{ tag: 'head', data: Buffer.from('head') }] });

    assert.throws(() => readWoff2CodePoints(file), /no cmap table/);
  });
});
