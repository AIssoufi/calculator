import { EXTRA_LAYOUT_FEATURES } from '../constants.mjs';
import { formatUnicodeRanges } from './code-points.mjs';
import {
  AXES_SEPARATOR,
  INSTANCER_OUTPUT_OPTION,
  INSTANCER_SUBCOMMAND,
  KEPT_NAME_IDS,
  OPTION_LIST_SEPARATOR,
  OUTPUT_FLAVOR,
  SUBSET_SUBCOMMAND
} from './constants.mjs';

/**
 * Gives the arguments of `fonttools varLib.instancer` that limit the axes of a variable font: a
 * range keeps them variable, a single value pins them, which makes a static font.
 *
 * @param {{ sourcePath: string, axes: string, outputPath: string }} params - Variable font, axis
 * limits such as `wght=400:600`, and file to write.
 * @returns {string[]} The arguments, without the `fonttools` command itself.
 * @throws {Error} When the axis limits are empty.
 * @example
 * const sourcePath = 'Sora[wght].ttf';
 *
 * buildInstancerArgs({ sourcePath, axes: 'wght=400:600', outputPath: 'sora.ttf' });
 * // ['varLib.instancer', 'Sora[wght].ttf', 'wght=400:600', '--output', 'sora.ttf']
 */
export const buildInstancerArgs = ({ sourcePath, axes, outputPath }) => {
  const axisLimits = String(axes ?? '')
    .split(AXES_SEPARATOR)
    .filter(Boolean);

  if (axisLimits.length === 0) {
    throw new Error(`No axis limits to apply to ${sourcePath}`);
  }

  return [INSTANCER_SUBCOMMAND, sourcePath, ...axisLimits, INSTANCER_OUTPUT_OPTION, outputPath];
};

/**
 * Gives the arguments of `fonttools subset` that cut a font to the given characters, with the
 * default layout features plus {@link EXTRA_LAYOUT_FEATURES}, every name record, and the `woff2`
 * format.
 *
 * @param {{ fontPath: string, codePoints: number[], outputPath: string }} params - Font to cut,
 * code points to keep, and file to write.
 * @returns {string[]} The arguments, without the `fonttools` command itself.
 * @throws {Error} When there is no code point to keep.
 * @throws {RangeError} When a value is not a code point.
 */
export const buildSubsetArgs = ({ fontPath, codePoints, outputPath }) => {
  const unicodes = formatUnicodeRanges(codePoints ?? []);

  if (unicodes === '') {
    throw new Error(`No character to keep in ${fontPath}`);
  }

  return [
    SUBSET_SUBCOMMAND,
    fontPath,
    `--unicodes=${unicodes}`,
    `--flavor=${OUTPUT_FLAVOR}`,
    `--layout-features+=${EXTRA_LAYOUT_FEATURES.join(OPTION_LIST_SEPARATOR)}`,
    `--name-IDs=${KEPT_NAME_IDS}`,
    `--output-file=${outputPath}`
  ];
};
