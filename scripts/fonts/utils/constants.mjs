// Constants of the helpers of this folder: how a code point is written, the arguments of
// fontTools, and the layout of the WOFF2 files and of their `cmap` table.
// Specifications: https://www.w3.org/TR/WOFF2/ and
// https://learn.microsoft.com/typography/opentype/spec/cmap

/** Highest Unicode code point. */
export const MAX_CODE_POINT = 0x10ffff;

/** Prefix of a code point written as Unicode does, such as `U+202F`. */
export const CODE_POINT_PREFIX = 'U+';

/** Fewest hexadecimal digits of a written code point, and the digit that pads it to them. */
export const CODE_POINT_MIN_DIGITS = 4;
export const CODE_POINT_PAD = '0';

/** Base of the digits of a written code point. */
export const HEXADECIMAL = 16;

/** Separators of the ranges of code points that `fonttools subset` reads, and of their ends. */
export const RANGE_SEPARATOR = ',';
export const RANGE_END_SEPARATOR = '-';

/** Separator of the items of a list option of fontTools, such as `--layout-features+=tnum,ss01`. */
export const OPTION_LIST_SEPARATOR = ',';

/** Subcommand of fontTools that limits the axes of a variable font, and its output option. */
export const INSTANCER_SUBCOMMAND = 'varLib.instancer';
export const INSTANCER_OUTPUT_OPTION = '--output';

/** Subcommand of fontTools that keeps some characters of a font. */
export const SUBSET_SUBCOMMAND = 'subset';

/** Format of the files that `fonttools subset` writes, compressed with Brotli. */
export const OUTPUT_FLAVOR = 'woff2';

/**
 * Name records kept by `fonttools subset`: all of them, so that the copyright and the license of
 * the font (records 0, 13 and 14) stay in each file, and the names of the axes of a variable
 * font.
 */
export const KEPT_NAME_IDS = '*';

/** Separator of the axis limits of `fonttools varLib.instancer`, as in `wght=400:600 wdth=100`. */
export const AXES_SEPARATOR = /\s+/;

/** Signature that starts every WOFF2 file, `wOF2`, and its offset. */
export const WOFF2_SIGNATURE = 0x774f4632;
export const SIGNATURE_OFFSET = 0;

/** Flavor of a font collection, `ttcf`, whose directory this reader does not read. */
export const COLLECTION_FLAVOR = 0x74746366;

/** Size of the WOFF2 header, in bytes. */
export const HEADER_SIZE = 48;

/** Offsets of the header fields that the reader needs. */
export const FLAVOR_OFFSET = 4;
export const TABLE_COUNT_OFFSET = 12;
export const COMPRESSED_SIZE_OFFSET = 20;

/**
 * Tags that the table directory names by their index in this list, in the order of the
 * specification (5.2 Table Directory Format); index 63 means that the tag follows.
 */
export const KNOWN_TAGS = Object.freeze(
  // prettier-ignore
  [
    'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca',
    'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea',
    'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL',
    'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar',
    'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat',
    'Gloc', 'Feat', 'Sill'
  ]
);

/** Index of the flags byte that announces a tag written after it. */
export const ARBITRARY_TAG_INDEX = 63;

/** Size of the flags byte of a directory entry. */
export const FLAGS_SIZE = 1;

/** Bits of the flags byte that hold the tag index. */
export const TAG_INDEX_MASK = 0x3f;

/** Shift of the bits of the flags byte that hold the transformation version. */
export const TRANSFORM_VERSION_SHIFT = 6;

/** Tables whose transformation version 3, rather than 0, means that they are not transformed. */
export const GLYPH_TABLES = Object.freeze(['glyf', 'loca']);
export const GLYPH_TABLES_NULL_TRANSFORM = 3;
export const NULL_TRANSFORM = 0;

/** Size of a tag, in bytes, and the encoding of its four characters. */
export const TAG_SIZE = 4;
export const TAG_ENCODING = 'latin1';

/** Tag of the table that maps the characters to glyphs. */
export const CMAP_TAG = 'cmap';

/** Longest UIntBase128 number, in bytes. */
export const BASE128_MAX_BYTES = 5;

/** Bit of a UIntBase128 byte that announces another byte, and the bits of its value. */
export const BASE128_CONTINUATION_BIT = 0x80;
export const BASE128_VALUE_BITS = 0x7f;
export const BASE128_FACTOR = 0x80;

/** Largest value that one more UIntBase128 byte can extend without passing 32 bits. */
export const BASE128_MAX_BEFORE_SHIFT = 0x1ffffff;

/** Offset of the number of encoding records in the `cmap` header, and the size of that header. */
export const CMAP_RECORD_COUNT_OFFSET = 2;
export const CMAP_HEADER_SIZE = 4;

/** Size of an encoding record of `cmap`, and the offsets of its fields. */
export const CMAP_RECORD_SIZE = 8;
export const RECORD_PLATFORM_OFFSET = 0;
export const RECORD_ENCODING_OFFSET = 2;
export const RECORD_SUBTABLE_OFFSET = 4;

/** Platforms and encodings of the Unicode subtables of `cmap`. */
export const UNICODE_PLATFORM = 0;
export const WINDOWS_PLATFORM = 3;
export const WINDOWS_UNICODE_ENCODINGS = Object.freeze([1, 10]);

/** Formats of the subtables that map code points to glyphs: segments, then 32-bit groups. */
export const SEGMENT_FORMAT = 4;
export const GROUP_FORMAT = 12;

/** Offsets in a format 4 subtable, and the code point that ends its last segment. */
export const SEGMENT_COUNT_X2_OFFSET = 6;
export const END_CODES_OFFSET = 14;
export const RESERVED_PAD_SIZE = 2;
export const SEGMENT_FIELD_SIZE = 2;
export const LAST_SEGMENT_END = 0xffff;

/** Range offset of a format 4 segment that maps its code points with its delta alone. */
export const DELTA_ONLY_RANGE_OFFSET = 0;

/** Size of a glyph index in the glyph array of a format 4 subtable. */
export const GLYPH_ID_SIZE = 2;

/** Offsets and sizes in a format 12 subtable, and of the fields of each of its groups. */
export const GROUP_COUNT_OFFSET = 12;
export const GROUPS_OFFSET = 16;
export const GROUP_SIZE = 12;
export const GROUP_END_CODE_OFFSET = 4;
export const GROUP_START_GLYPH_OFFSET = 8;

/** Glyph of the characters that a font lacks. */
export const MISSING_GLYPH = 0;

/** Glyph indexes of format 4 wrap around 16 bits. */
export const GLYPH_INDEX_MASK = 0xffff;
