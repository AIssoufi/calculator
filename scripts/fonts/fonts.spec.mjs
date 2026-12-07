// Checks the font files that the site serves against the lists of constants.mjs and
// characters.mjs: each file holds the required characters, the files fit the font budget, each
// family ships its license, and src/styles/fonts.css declares each file once, with its weights.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';
import { getRequiredCodePoints, MISSING_CHARACTERS_BY_FAMILY } from './characters.mjs';
import {
  FONT_FACES_STYLESHEET,
  FONT_FAMILIES,
  FONTS_BUDGET_BYTES,
  FONTS_DIRECTORY,
  LICENSE_FILE_NAME
} from './constants.mjs';
import { formatCodePoint } from './utils/code-points.mjs';
import { readWoff2CodePoints } from './utils/woff2.mjs';

/** Root of the repository, from this folder. */
const REPOSITORY_ROOT = join(import.meta.dirname, '..', '..');

/** Folder of the font files, from the root. */
const fontsDirectory = join(REPOSITORY_ROOT, FONTS_DIRECTORY);

/** Extension of the font files. */
const FONT_EXTENSION = '.woff2';

/** Path under which the site serves the files of FONTS_DIRECTORY. */
const FONTS_URL_PATH = '/fonts/';

/** Title of the license that every family ships with. */
const LICENSE_TITLE = 'SIL Open Font License, Version 1.1';

/** An `@font-face` rule of a stylesheet, and the declarations of its body. */
const FONT_FACE_PATTERN = /@font-face\s*\{([^}]*)\}/g;

/** Quotes around a family name or a URL, which the comparison leaves out. */
const QUOTES_PATTERN = /['"]/g;

// Lists the files of a folder and of its subfolders, as paths relative to it.
const listFiles = directory =>
  readdirSync(directory, { recursive: true })
    .map(String)
    .filter(path => statSync(join(directory, path)).isFile())
    .map(path => relative(directory, join(directory, path)))
    .sort();

// Reads the descriptors of each `@font-face` rule of a stylesheet, quotes and comments left out.
const readFontFaces = css =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(FONT_FACE_PATTERN)].map(([, body]) =>
    Object.fromEntries(
      body
        .split(';')
        .map(declaration => declaration.trim())
        .filter(Boolean)
        .map(declaration => {
          const separatorIndex = declaration.indexOf(':');

          return [
            declaration.slice(0, separatorIndex).trim(),
            declaration
              .slice(separatorIndex + 1)
              .trim()
              .replace(QUOTES_PATTERN, '')
          ];
        })
    )
  );

const fontFiles = FONT_FAMILIES.flatMap(({ family, folder, files }) =>
  files.map(file => ({ ...file, family, folder, path: join(FONTS_DIRECTORY, folder, file.output) }))
);

describe(`the font files of ${FONTS_DIRECTORY}`, () => {
  for (const { family, path } of fontFiles) {
    const missingCodePoints = MISSING_CHARACTERS_BY_FAMILY[family] ?? [];

    it(`${path} holds every required character`, () => {
      const codePoints = readWoff2CodePoints(readFileSync(join(REPOSITORY_ROOT, path)));
      const absentCodePoints = getRequiredCodePoints()
        .filter(codePoint => !codePoints.has(codePoint))
        .filter(codePoint => !missingCodePoints.includes(codePoint))
        .map(formatCodePoint);

      assert.deepEqual(absentCodePoints, [], 'the required characters missing from the file');
    });

    // A family that gains a character listed as missing has it removed from the list, so that the
    // list stays true, and the deviation that recorded it gets a follow-up.
    it(`${path} lacks only the characters that ${family} does not have`, () => {
      const codePoints = readWoff2CodePoints(readFileSync(join(REPOSITORY_ROOT, path)));
      const presentCodePoints = missingCodePoints
        .filter(codePoint => codePoints.has(codePoint))
        .map(formatCodePoint);

      assert.deepEqual(presentCodePoints, [], 'the characters listed as missing but present');
    });
  }

  for (const { family, folder } of FONT_FAMILIES) {
    it(`ships the license of ${family}`, () => {
      const license = readFileSync(join(fontsDirectory, folder, LICENSE_FILE_NAME), 'utf8');

      assert.ok(license.includes(LICENSE_TITLE), `${folder}/${LICENSE_FILE_NAME} is the SIL OFL`);
    });
  }

  it('holds the listed font files and licenses, and nothing else', () => {
    const expectedFiles = FONT_FAMILIES.flatMap(({ folder, files }) => [
      join(folder, LICENSE_FILE_NAME),
      ...files.map(({ output }) => join(folder, output))
    ]).sort();

    assert.deepEqual(listFiles(fontsDirectory), expectedFiles);
  });

  it(`weighs ${FONTS_BUDGET_BYTES} bytes at most in all`, () => {
    const totalBytes = listFiles(fontsDirectory)
      .filter(path => path.endsWith(FONT_EXTENSION))
      .reduce((total, path) => total + statSync(join(fontsDirectory, path)).size, 0);

    assert.ok(totalBytes <= FONTS_BUDGET_BYTES, `the fonts weigh ${totalBytes} bytes`);
  });
});

describe(`the @font-face rules of ${FONT_FACES_STYLESHEET}`, () => {
  it('declare each font file once, with its family and weights, shown at once with swap', () => {
    const fontFaces = readFontFaces(
      readFileSync(join(REPOSITORY_ROOT, FONT_FACES_STYLESHEET), 'utf8')
    );
    const expectedFontFaces = fontFiles.map(({ family, folder, output, weight }) => ({
      'font-display': 'swap',
      'font-family': family,
      'font-style': 'normal',
      'font-weight': weight,
      src: `url(${FONTS_URL_PATH}${folder}/${output}) format(woff2)`
    }));

    assert.deepEqual(fontFaces, expectedFontFaces);
  });
});
