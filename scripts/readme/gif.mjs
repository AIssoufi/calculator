import gifenc from 'gifenc';

// gifenc is a CommonJS module for Node.js, whose functions come as the properties of its export.
const { GIFEncoder, applyPalette, quantize } = gifenc;

/** Bytes of a pixel in RGBA. */
const RGBA_BYTES = 4;

/** Loop count of a GIF that plays forever. */
const LOOP_FOREVER = 0;

/** Disposal of a frame that stays under the next one, whose transparent pixels show it. */
const KEEP_PREVIOUS_FRAME = 1;

/** Placeholder color of the transparent index, which no pixel shows. */
const TRANSPARENT_PLACEHOLDER = Object.freeze([0, 0, 0]);

/**
 * Picks frames of a film at a steady rate: for each tick from its first frame to its last, the
 * frame shown at that moment, the last one taken at or before it. A screencast sends a frame only
 * when the page changes, at an uneven pace; a GIF shows each frame for the same time.
 *
 * @param {object} params
 * @param {readonly number[]} params.times When each frame was taken, in ms, in increasing order.
 * @param {number} params.intervalMs Time between two ticks, above 0.
 * @returns {number[]} The index of the frame of each tick; none for no frame or a wrong interval.
 * @example
 *   pickFramesAtRate({ times: [0, 30, 120], intervalMs: 50 }); // [0, 1, 1]
 */
export const pickFramesAtRate = ({ times, intervalMs }) => {
  const isValidInterval = Number.isFinite(intervalMs) && intervalMs > 0;

  if (times.length === 0 || !isValidInterval) {
    return [];
  }

  const [start] = times;
  const tickCount = Math.floor((times.at(-1) - start) / intervalMs) + 1;
  const picked = [];
  let frameIndex = 0;

  for (let tick = 0; tick < tickCount; tick += 1) {
    const moment = start + tick * intervalMs;

    while (frameIndex + 1 < times.length && times[frameIndex + 1] <= moment) {
      frameIndex += 1;
    }

    picked.push(frameIndex);
  }

  return picked;
};

/**
 * Takes every few frames into one buffer of pixels, from which a palette is drawn that fits the
 * whole film: its calm start, its bursts and its end.
 *
 * @param {object} params
 * @param {readonly Uint8Array[]} params.frames The frames, in RGBA.
 * @param {number} params.step Every how many frames to sample, at least 1.
 * @returns {Uint8Array} The pixels of the sampled frames, end to end.
 */
export const samplePixels = ({ frames, step }) => {
  const safeStep = Math.max(1, Math.floor(step));
  const sampled = frames.filter((_, index) => index % safeStep === 0);
  const pixels = new Uint8Array(sampled.reduce((total, frame) => total + frame.length, 0));

  sampled.reduce((offset, frame) => {
    pixels.set(frame, offset);

    return offset + frame.length;
  }, 0);

  return pixels;
};

/**
 * Marks transparent the pixels that a frame shares with the previous one, which stays under it:
 * long runs of one index, which the compression of the GIF shrinks to a few bytes.
 *
 * @param {object} params
 * @param {Uint8Array} params.previous The indexes of the previous frame, as shown.
 * @param {Uint8Array} params.current The indexes of this frame, the same length.
 * @param {number} params.transparentIndex The index of the transparent color.
 * @returns {Uint8Array} The indexes to write.
 * @example
 *   maskUnchangedPixels({ previous: Uint8Array.of(1, 2), current: Uint8Array.of(1, 3), transparentIndex: 255 });
 *   // Uint8Array [255, 3]
 */
export const maskUnchangedPixels = ({ previous, current, transparentIndex }) =>
  current.map((index, position) => (index === previous[position] ? transparentIndex : index));

/**
 * Encodes frames of one size into a GIF that loops: one palette for the whole film, and each
 * frame after the first written as what changed since the previous one.
 *
 * @param {object} params
 * @param {readonly Uint8Array[]} params.frames The frames, in RGBA, at least one.
 * @param {number} params.width Width of a frame, in pixels.
 * @param {number} params.height Height of a frame, in pixels.
 * @param {number} params.frameMs How long each frame shows.
 * @param {number} params.paletteSize Colors of the palette, at most 255: one more stays transparent.
 * @param {number} params.sampleStep Every how many frames the palette samples the colors.
 * @returns {Uint8Array} The GIF.
 */
export const encodeGif = ({ frames, width, height, frameMs, paletteSize, sampleStep }) => {
  if (frames.length === 0) {
    throw new Error('encodeGif needs at least one frame');
  }

  const isWrongSize = frames.some(frame => frame.length !== width * height * RGBA_BYTES);

  if (isWrongSize) {
    throw new Error(`each frame must hold ${width} × ${height} RGBA pixels`);
  }

  const palette = [...quantize(samplePixels({ frames, step: sampleStep }), paletteSize)];
  const transparentIndex = palette.length;
  const encoder = GIFEncoder();

  palette.push([...TRANSPARENT_PLACEHOLDER]);
  frames.reduce((previous, frame, frameIndex) => {
    const current = applyPalette(frame, palette.slice(0, transparentIndex));
    const isFirst = frameIndex === 0;

    encoder.writeFrame(
      isFirst ? current : maskUnchangedPixels({ previous, current, transparentIndex }),
      width,
      height,
      isFirst
        ? { palette, delay: frameMs, repeat: LOOP_FOREVER, dispose: KEEP_PREVIOUS_FRAME }
        : { delay: frameMs, transparent: true, transparentIndex, dispose: KEEP_PREVIOUS_FRAME }
    );

    return current;
  }, new Uint8Array(0));
  encoder.finish();

  return encoder.bytes();
};
