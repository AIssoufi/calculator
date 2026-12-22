// Cuts the font files of public/fonts/ from their sources, so that the subset can be redone the
// same way: it downloads each source and license from the google/fonts commit of constants.mjs,
// checks their SHA-256, limits the weights of the variable fonts with `fonttools varLib.instancer`,
// then keeps the required characters of characters.mjs with `fonttools subset`, and writes each
// `woff2` file with the license of its family. fontTools is not a dependency of the project: run
// the script with the `fonttools` command of fontTools and Brotli on the PATH (see
// docs/development/styles.md).
// Usage: node scripts/fonts/subset-fonts.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getRequiredCodePoints } from './characters.mjs';
import {
  FONT_FAMILIES,
  FONTS_DIRECTORY,
  LICENSE_FILE_NAME,
  SOURCE_BASE_URL,
  SOURCE_COMMIT_DATE
} from './constants.mjs';
import { buildInstancerArgs, buildSubsetArgs } from './utils/commands.mjs';

/** Command of fontTools, whose `varLib.instancer` and `subset` subcommands cut the fonts. */
const FONTTOOLS_COMMAND = 'fonttools';

/** Milliseconds in a second: `SOURCE_DATE_EPOCH` counts seconds. */
const MS_PER_SECOND = 1000;

/** Environment of fontTools, with the date it writes in the fonts instead of the current time. */
const FONTTOOLS_ENV = {
  ...process.env,
  SOURCE_DATE_EPOCH: String(Date.parse(SOURCE_COMMIT_DATE) / MS_PER_SECOND)
};

/**
 * Downloads a source file of the google/fonts commit and checks that it is the expected one.
 *
 * @param {import('./constants.mjs').FontSource} source - Path and SHA-256 of the file.
 * @returns {Promise<Buffer>} Its content.
 */
const download = async source => {
  const encodedPath = source.path.split('/').map(encodeURIComponent).join('/');
  const response = await fetch(new URL(encodedPath, SOURCE_BASE_URL));

  if (!response.ok) {
    throw new Error(`${source.path} answered ${response.status}`);
  }

  const content = Buffer.from(await response.arrayBuffer());
  const sha256 = createHash('sha256').update(content).digest('hex');

  if (sha256 !== source.sha256) {
    throw new Error(`${source.path} has the SHA-256 ${sha256}, not ${source.sha256}`);
  }

  return content;
};

/**
 * Runs fontTools with the given arguments, its output shown in the terminal.
 *
 * @param {string[]} args - Subcommand and its arguments.
 */
const runFonttools = args =>
  execFileSync(FONTTOOLS_COMMAND, args, { env: FONTTOOLS_ENV, stdio: 'inherit' });

const workDirectory = mkdtempSync(join(tmpdir(), 'subset-fonts-'));
const codePoints = getRequiredCodePoints();

try {
  for (const { folder, license, files } of FONT_FAMILIES) {
    const familyDirectory = join(FONTS_DIRECTORY, folder);

    mkdirSync(familyDirectory, { recursive: true });
    writeFileSync(join(familyDirectory, LICENSE_FILE_NAME), await download(license));

    for (const { output, axes, source } of files) {
      const sourcePath = join(workDirectory, output.replace(/\.woff2$/, '.source.ttf'));
      const instancePath = join(workDirectory, output.replace(/\.woff2$/, '.instance.ttf'));
      const outputPath = join(familyDirectory, output);

      writeFileSync(sourcePath, await download(source));

      if (axes) {
        runFonttools(buildInstancerArgs({ sourcePath, axes, outputPath: instancePath }));
      }

      runFonttools(
        buildSubsetArgs({ fontPath: axes ? instancePath : sourcePath, codePoints, outputPath })
      );
      console.log(`Wrote ${outputPath}`);
    }
  }
} finally {
  rmSync(workDirectory, { recursive: true, force: true });
}
