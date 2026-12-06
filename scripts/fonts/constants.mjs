/** Folder of the font files in the repository; the site serves it from `/fonts/`. */
export const FONTS_DIRECTORY = 'public/fonts';

/** Stylesheet that declares the `@font-face` rules of the font files. */
export const FONT_FACES_STYLESHEET = 'src/styles/fonts.css';

/** Most bytes that the font files may weigh in all: the font budget of the redesign (R4). */
export const FONTS_BUDGET_BYTES = 100_000;

/**
 * Commit of https://github.com/google/fonts that the sources come from, so that the subset is
 * redone alike.
 */
export const SOURCE_COMMIT = '4662aa00aa3cbe69de11428b65ead922c2ab9683';

/**
 * Date of that commit, which fontTools writes in the fonts instead of the current time, through
 * `SOURCE_DATE_EPOCH`, so that the subset gives the same files each time.
 */
export const SOURCE_COMMIT_DATE = '2026-12-04T15:48:53Z';

/** Address of the raw files of that commit, followed by the path of a source in the repository. */
export const SOURCE_BASE_URL = `https://raw.githubusercontent.com/google/fonts/${SOURCE_COMMIT}/`;

/** Name of the license file written next to the font files of each family. */
export const LICENSE_FILE_NAME = 'OFL.txt';

/**
 * Layout features kept on top of the default ones of `fonttools subset`: `tnum` holds the tabular
 * figures that `font-variant-numeric: tabular-nums` asks for.
 */
export const EXTRA_LAYOUT_FEATURES = Object.freeze(['tnum']);

/**
 * @typedef {object} FontSource
 * @property {string} path - Path of the file in the google/fonts repository.
 * @property {string} sha256 - SHA-256 of the file at {@link SOURCE_COMMIT}, in hexadecimal.
 */

/**
 * @typedef {object} FontFile
 * @property {string} output - Name of the `woff2` file in the folder of its family.
 * @property {string} weight - Value of the `font-weight` descriptor of its `@font-face` rule: one
 * weight, or the range that a variable font covers.
 * @property {string} [axes] - Axis limits that `fonttools varLib.instancer` applies to a variable
 * source first: a range keeps the font variable, a single value makes a static instance.
 * @property {FontSource} source - Font that the file is cut from.
 */

/**
 * @typedef {object} FontFamily
 * @property {string} family - Name of the family, as the tokens and the `@font-face` rules
 * write it.
 * @property {string} folder - Folder of its files and its license in {@link FONTS_DIRECTORY}.
 * @property {FontSource} license - Its SIL Open Font License, which ships with its files.
 * @property {FontFile[]} files - Its files, one per weight or range of weights.
 */

/**
 * The three families of the design system and the weights that its typography tokens use (`type`
 * group of `tokens.json`): Chakra Petch 400 and 500 for the figures and 600 for the logo, Sora 400
 * to 600 for the interface, JetBrains Mono 400 for the expressions. Chakra Petch has a static file
 * per weight; Sora and JetBrains Mono are variable fonts, limited here to the weights in use.
 *
 * @type {readonly FontFamily[]}
 */
export const FONT_FAMILIES = Object.freeze([
  {
    family: 'Chakra Petch',
    folder: 'chakra-petch',
    license: {
      path: 'ofl/chakrapetch/OFL.txt',
      sha256: '13831d02389d917d22fcfa6c79f98f8acbf61d230add0e73a4d4dc5f3bfb9e56'
    },
    files: [
      {
        output: 'chakra-petch-400.woff2',
        weight: '400',
        source: {
          path: 'ofl/chakrapetch/ChakraPetch-Regular.ttf',
          sha256: '98fcd638baa5c81ff0316b7538ce330ee3b23b1302726de3526d5933a8ecf986'
        }
      },
      {
        output: 'chakra-petch-500.woff2',
        weight: '500',
        source: {
          path: 'ofl/chakrapetch/ChakraPetch-Medium.ttf',
          sha256: 'd480f4f97405fac3600652e2e14fd0b14339031c0af4da11582994878f04d919'
        }
      },
      {
        output: 'chakra-petch-600.woff2',
        weight: '600',
        source: {
          path: 'ofl/chakrapetch/ChakraPetch-SemiBold.ttf',
          sha256: '45264de3204ddbd5fb3e14a2402acd5c630d16650ae5fc221d2c52da46a6734b'
        }
      }
    ]
  },
  {
    family: 'Sora',
    folder: 'sora',
    license: {
      path: 'ofl/sora/OFL.txt',
      sha256: 'ba0b9729c9428ba79a0459ab8ec575791b51509dbec213e383d0316d37fec299'
    },
    files: [
      {
        output: 'sora-400-600.woff2',
        weight: '400 600',
        axes: 'wght=400:600',
        source: {
          path: 'ofl/sora/Sora[wght].ttf',
          sha256: '84ff7096ae3ec6c8be47d906d1a0ba4de7f2ce78c615275c77301964a316e16c'
        }
      }
    ]
  },
  {
    family: 'JetBrains Mono',
    folder: 'jetbrains-mono',
    license: {
      path: 'ofl/jetbrainsmono/OFL.txt',
      sha256: 'b2fe5e8987594e9ffd1d2ca52a2f5d73eb8335243893c5d6254b5ad69269591d'
    },
    files: [
      {
        output: 'jetbrains-mono-400.woff2',
        weight: '400',
        axes: 'wght=400',
        source: {
          path: 'ofl/jetbrainsmono/JetBrainsMono[wght].ttf',
          sha256: '48715a42ec242c21e9f02692891e147d022299a52e48d5e413e1a942193ffeda'
        }
      }
    ]
  }
]);
