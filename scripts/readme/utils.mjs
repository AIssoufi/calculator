/**
 * @typedef {object} Box
 * @property {number} x Left edge, in CSS pixels.
 * @property {number} y Top edge, in CSS pixels.
 * @property {number} width Width, in CSS pixels.
 * @property {number} height Height, in CSS pixels.
 */

/**
 * The smallest box that holds every given box, such as the calculator and its history panel.
 *
 * @param {readonly Box[]} boxes The boxes, at least one.
 * @returns {Box} The box that holds them.
 * @example
 *   unionBoxes([{ x: 0, y: 0, width: 10, height: 10 }, { x: 20, y: 5, width: 10, height: 10 }]);
 *   // { x: 0, y: 0, width: 30, height: 15 }
 */
export const unionBoxes = boxes => {
  if (boxes.length === 0) {
    throw new Error('unionBoxes needs at least one box');
  }

  const left = Math.min(...boxes.map(box => box.x));
  const top = Math.min(...boxes.map(box => box.y));
  const right = Math.max(...boxes.map(box => box.x + box.width));
  const bottom = Math.max(...boxes.map(box => box.y + box.height));

  return { x: left, y: top, width: right - left, height: bottom - top };
};

/**
 * Grows a box by a margin on each side, in whole pixels, without leaving the page: the clip of a
 * screenshot.
 *
 * @param {object} params
 * @param {Box} params.box The part of the page to frame.
 * @param {number} params.margin Margin added on each side, in CSS pixels.
 * @param {{ width: number, height: number }} params.bounds Size of the page, which the clip stays in.
 * @returns {Box} The clip, in whole pixels.
 * @example
 *   expandBox({ box: { x: 5, y: 30, width: 10, height: 10 }, margin: 20, bounds: { width: 100, height: 100 } });
 *   // { x: 0, y: 10, width: 35, height: 50 }
 */
export const expandBox = ({ box, margin, bounds }) => {
  const left = Math.max(0, Math.floor(box.x - margin));
  const top = Math.max(0, Math.floor(box.y - margin));
  const right = Math.min(bounds.width, Math.ceil(box.x + box.width + margin));
  const bottom = Math.min(bounds.height, Math.ceil(box.y + box.height + margin));

  return { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
};

/** Step of the state of {@link createRandom} at each draw, the constant of Mulberry32. */
const MULBERRY_INCREMENT = 0x6d2b79f5;

/** Size of the range of an unsigned 32-bit integer, which divides it into [0, 1). */
const UINT32_RANGE = 2 ** 32;

/**
 * A generator of numbers in [0, 1) from a seed, Mulberry32: the same seed gives the same numbers,
 * so that a drawn image stays the same from one capture to the next.
 *
 * @param {number} seed Any integer.
 * @returns {() => number} The generator.
 * @example
 *   const random = createRandom(7);
 *   random(); // the same number at each run
 */
export const createRandom = seed => {
  let state = seed >>> 0;

  return () => {
    state = (state + MULBERRY_INCREMENT) >>> 0;

    let value = state;

    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / UINT32_RANGE;
  };
};

/** Smallest and largest diameter of a dot of dust, in CSS pixels. */
const DOT_SIZE_RANGE_PX = Object.freeze({ min: 2, max: 7 });

/** Smallest and largest opacity of a dot of dust. */
const DOT_OPACITY_RANGE = Object.freeze({ min: 0.25, max: 0.85 });

/** A number of a range, from a draw in [0, 1). */
const pickInRange = ({ range, draw }) => range.min + (range.max - range.min) * draw;

/**
 * @typedef {object} Dot
 * @property {number} x Left of its center, in CSS pixels.
 * @property {number} y Top of its center, in CSS pixels.
 * @property {number} size Diameter, in CSS pixels.
 * @property {string} color Color, one of those given.
 * @property {number} opacity Opacity, from 0 to 1.
 */

/**
 * Scatters dots of dust over an area, like the ambient particles of the app, the same at each run.
 *
 * @param {object} params
 * @param {number} params.count How many dots.
 * @param {number} params.width Width of the area, in CSS pixels.
 * @param {number} params.height Height of the area, in CSS pixels.
 * @param {number} params.seed Seed of {@link createRandom}.
 * @param {readonly string[]} params.colors Colors the dots take in turn of the draws, at least one.
 * @returns {Dot[]} The dots.
 */
export const scatterDots = ({ count, width, height, seed, colors }) => {
  if (colors.length === 0) {
    return [];
  }

  const random = createRandom(seed);

  return Array.from({ length: Math.max(0, count) }, () => ({
    x: random() * width,
    y: random() * height,
    size: pickInRange({ range: DOT_SIZE_RANGE_PX, draw: random() }),
    color: colors[Math.floor(random() * colors.length)],
    opacity: pickInRange({ range: DOT_OPACITY_RANGE, draw: random() })
  }));
};

/**
 * Writes bytes as a `data:` URL, which a composed page shows without a request.
 *
 * @param {object} params
 * @param {Uint8Array} params.bytes The content.
 * @param {string} params.type Its media type, such as `image/png` or `font/woff2`.
 * @returns {string} The URL.
 */
export const toDataUrl = ({ bytes, type }) =>
  `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;
