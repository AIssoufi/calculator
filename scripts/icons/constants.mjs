// Constants of the rendering of the icons: where their sources and their copies are, which file
// each source gives at which size, and the layout of an ICO file of one PNG image.
// ICO format: https://learn.microsoft.com/previous-versions/ms997538(v=msdn.10)

/**
 * Folder of the designer's SVG sources of the icons, where the rendered files are kept next to
 * them, as the design handoff delivers them.
 */
export const SOURCES_FOLDER = 'docs/design/refonte-neon/icones';

/** Folder that the site serves from its root, where the manifest and the pages find the icons. */
export const PUBLIC_FOLDER = 'public';

/** Pixel density of the renders: one pixel of the icon per CSS pixel of its source. */
export const ICON_SCALE = 1;

/** Source of the icons shown as they are: the sign on its rounded tile, transparent corners. */
export const ICON_SOURCE = 'icon.svg';

/** Source of the icons that fill their square: the same art scaled into the safe zone. */
export const MASKABLE_ICON_SOURCE = 'icon-maskable.svg';

/** Source of the favicon: the tile and the bars only, without glow or sparks. */
export const FAVICON_SOURCE = 'favicon.svg';

/** Size of the large icons, which Chrome installs the app with and masks, in pixels. */
export const LARGE_ICON_SIZE = 512;

/** Size of the small icon that Chrome needs to install the app, in pixels. */
export const SMALL_ICON_SIZE = 192;

/** Size of the icon that iOS puts on its home screen, in pixels. */
export const APPLE_TOUCH_ICON_SIZE = 180;

/** Size of the image of the ICO favicon, in pixels. */
export const FAVICON_SIZE = 32;

/** Name of the ICO favicon, which browsers that do not read the SVG one take. */
export const FAVICON_ICO_NAME = 'favicon.ico';

/**
 * The PNG icons, each rendered from its source at its size, under the name that
 * `public/manifest.json` and the pages link.
 */
export const PNG_ICONS = Object.freeze([
  { source: ICON_SOURCE, name: 'icon-512.png', size: LARGE_ICON_SIZE },
  { source: ICON_SOURCE, name: 'icon-192.png', size: SMALL_ICON_SIZE },
  { source: MASKABLE_ICON_SOURCE, name: 'icon-maskable-512.png', size: LARGE_ICON_SIZE },
  { source: MASKABLE_ICON_SOURCE, name: 'apple-touch-icon.png', size: APPLE_TOUCH_ICON_SIZE }
]);

/**
 * Most bytes that the PNG icons may weigh in all, which the service worker downloads at the first
 * visit: their weight once compressed again, 193,719 bytes, rounded up to the next 10,000
 * (écart #381).
 */
export const ICONS_BUDGET_BYTES = 200_000;

/** Bytes that open every PNG file. */
export const PNG_SIGNATURE = Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Type of the first chunk of a PNG file, which holds the size of the image. */
export const PNG_HEADER_CHUNK_TYPE = 'IHDR';

/** Offsets of the type, the width and the height of the first chunk, in bytes from the start. */
export const PNG_HEADER_CHUNK_TYPE_OFFSET = 12;
export const PNG_WIDTH_OFFSET = 16;
export const PNG_HEIGHT_OFFSET = 20;

/** Lengths of the length, the type and the CRC of a PNG chunk, which frame its data, in bytes. */
export const PNG_CHUNK_LENGTH_BYTES = 4;
export const PNG_CHUNK_TYPE_BYTES = 4;
export const PNG_CHUNK_CRC_BYTES = 4;

/** Type of the chunks that hold the compressed data of the image, one after another. */
export const PNG_IMAGE_DATA_CHUNK_TYPE = 'IDAT';

/** Fewest bytes of a PNG file that hold its size: the signature, then the start of `IHDR`. */
export const PNG_SIZE_END = 24;

/** Length of the header of an ICO file, and of the entry of each of its images, in bytes. */
export const ICO_HEADER_BYTES = 6;
export const ICO_ENTRY_BYTES = 16;

/** Value of the reserved fields of the header and of an entry. */
export const ICO_RESERVED = 0;

/** Type of the header of an icon file, as opposed to a cursor file (2). */
export const ICO_TYPE_ICON = 1;

/** Number of images of the files written here: one PNG image. */
export const ICO_IMAGE_COUNT = 1;

/** Number of colors of the palette of an image that has none, such as a PNG image. */
export const ICO_NO_PALETTE = 0;

/** Color planes and bits of each pixel of an RGBA image. */
export const ICO_COLOR_PLANES = 1;
export const ICO_BITS_PER_PIXEL = 32;

/** Largest side of an image of an ICO file, which its entry writes as 0, in pixels. */
export const ICO_MAX_SIZE = 256;
