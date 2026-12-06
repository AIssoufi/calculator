import type { Point } from '../../types';
import { ALPHA_CHANNEL, DISSOLVE, RGBA_CHANNEL_COUNT } from '../constants';

/** What {@link pickOpaquePoints} needs. */
interface PickOpaquePointsParams {
  /** Pixels of the image, four channels each, row by row. */
  data: ArrayLike<number>;
  /** Width of the image, in pixels. */
  width: number;
  /** Height of the image, in pixels. */
  height: number;
  /** Distance between two sampled pixels, in both directions: the `sample-step` token. */
  step: number;
  /** Alpha over which a pixel belongs to the text, out of 255. */
  alphaThreshold: number;
}

/** What {@link thinPoints} needs. */
interface ThinPointsParams {
  /** Points to thin out. */
  points: readonly Point[];
  /** Most points to keep: the `particle-clear-max` token. */
  maxCount: number;
}

/** What {@link sampleTextPoints} needs. */
interface SampleTextPointsParams {
  /** Size of the box of the text, in CSS pixels; the text is right-aligned in it. */
  size: { width: number; height: number };
  /** Text to sample. */
  text: string;
  /** CSS font of the text. */
  font: string;
  /** An opaque color to draw it with: only its alpha counts. */
  color: string;
  /** Distance between two sampled pixels: the `sample-step` token. */
  step: number;
  /** Most points to keep: the `particle-clear-max` token. */
  maxCount: number;
}

/**
 * Draws a text on a canvas of its own, out of the page, and gives the points of its pixels, at
 * most `maxCount` of them, evenly spaced: what a dissolving text turns into.
 *
 * @returns The points, from the top-left corner of the box; none when the browser cannot draw.
 */
export const sampleTextPoints = ({
  size,
  text,
  font,
  color,
  step,
  maxCount
}: SampleTextPointsParams): Point[] => {
  const mask = document.createElement('canvas');

  mask.width = Math.ceil(size.width);
  mask.height = Math.ceil(size.height);

  const isMaskEmpty = !(mask.width > 0 && mask.height > 0);
  const context = isMaskEmpty ? null : mask.getContext('2d');

  if (!context) {
    return [];
  }

  context.font = font;
  context.fillStyle = color;
  context.textAlign = 'right';
  context.textBaseline = 'alphabetic';
  context.fillText(text, mask.width, mask.height * DISSOLVE.baseline);

  const { data } = context.getImageData(0, 0, mask.width, mask.height);
  const points = pickOpaquePoints({
    data,
    width: mask.width,
    height: mask.height,
    step: Math.round(step),
    alphaThreshold: DISSOLVE.alphaThreshold
  });

  return thinPoints({ points, maxCount });
};

/**
 * Samples the pixels of an image on a grid, and keeps those of the text: the points that a
 * dissolving text turns into.
 *
 * @returns The points, from the top-left corner of the image, row by row.
 */
export const pickOpaquePoints = ({
  data,
  width,
  height,
  step,
  alphaThreshold
}: PickOpaquePointsParams): Point[] => {
  const points: Point[] = [];
  const isSamplingPossible = step >= 1 && width > 0 && height > 0;

  if (!isSamplingPossible) {
    return points;
  }

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const alpha = data[(y * width + x) * RGBA_CHANNEL_COUNT + ALPHA_CHANNEL] ?? 0;

      if (alpha > alphaThreshold) {
        points.push({ x, y });
      }
    }
  }

  return points;
};

/**
 * Keeps evenly spaced points, at most `maxCount` of them, so that a long text does not exceed the
 * cap of the dissolution.
 *
 * @returns The points kept, in their order; none when the cap is not a positive number.
 */
export const thinPoints = ({ points, maxCount }: ThinPointsParams): Point[] => {
  const isCapUsable = maxCount >= 1;

  if (!isCapUsable) {
    return [];
  }

  const stride = Math.max(1, Math.ceil(points.length / maxCount));

  return points.filter((_, index) => index % stride === 0);
};
