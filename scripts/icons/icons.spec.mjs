// Checks the icons that render-icons.mjs writes, as they are committed: each one is the same file
// in public/ and next to its source in the design handoff, at the size of its list, compressed
// again at the best level of zlib, the PNG icons within their budget, and the favicons the copy of
// their source and an ICO file of one 32 × 32 PNG image.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  FAVICON_ICO_NAME,
  FAVICON_SIZE,
  FAVICON_SOURCE,
  ICONS_BUDGET_BYTES,
  PNG_ICONS,
  PUBLIC_FOLDER,
  SOURCES_FOLDER
} from './constants.mjs';
import { wrapPngInIco } from './ico.mjs';
import { readPngSize, recompressPng } from './png.mjs';

/** Root of the repository, from this folder. */
const REPOSITORY_ROOT = join(import.meta.dirname, '..', '..');

/** Length of the header and of the one entry of the ICO favicon, in bytes. */
const ICO_PREFIX_BYTES = 22;

// Reads a file of a folder of the repository.
const readRepositoryFile = ({ folder, name }) => readFileSync(join(REPOSITORY_ROOT, folder, name));

// Reads the copy that the site serves and the one kept next to the sources.
const readBothCopies = name => ({
  served: readRepositoryFile({ folder: PUBLIC_FOLDER, name }),
  kept: readRepositoryFile({ folder: SOURCES_FOLDER, name })
});

describe('the rendered icons', () => {
  for (const { name, size } of PNG_ICONS) {
    it(`serves ${name} at ${size} × ${size}, as kept next to its source`, () => {
      const { served, kept } = readBothCopies(name);

      assert.deepEqual(readPngSize(served), { width: size, height: size });
      assert.ok(served.equals(kept), `${PUBLIC_FOLDER}/${name} and ${SOURCES_FOLDER}/${name}`);
    });

    // Compressing the same filtered rows again gives the same bytes only once they are.
    it(`serves ${name} compressed at the best level`, () => {
      const { served } = readBothCopies(name);

      assert.ok(recompressPng(served).equals(served), `${PUBLIC_FOLDER}/${name}`);
    });
  }

  it(`weighs ${ICONS_BUDGET_BYTES} bytes at most in all for the PNG icons`, () => {
    const totalBytes = PNG_ICONS.reduce(
      (total, { name }) => total + readBothCopies(name).served.length,
      0
    );

    assert.ok(totalBytes <= ICONS_BUDGET_BYTES, `the PNG icons weigh ${totalBytes} bytes`);
  });

  it(`serves ${FAVICON_ICO_NAME} as one ${FAVICON_SIZE} × ${FAVICON_SIZE} PNG image`, () => {
    const { served, kept } = readBothCopies(FAVICON_ICO_NAME);
    const png = served.subarray(ICO_PREFIX_BYTES);

    assert.deepEqual(readPngSize(png), { width: FAVICON_SIZE, height: FAVICON_SIZE });
    assert.ok(served.equals(wrapPngInIco(png)), 'an ICO file of that image alone');
    assert.ok(recompressPng(png).equals(png), 'an image compressed at the best level');
    assert.ok(served.equals(kept), `${PUBLIC_FOLDER}/${FAVICON_ICO_NAME} and its copy`);
  });

  it(`serves ${FAVICON_SOURCE} as its source`, () => {
    const { served, kept } = readBothCopies(FAVICON_SOURCE);

    assert.ok(served.equals(kept), `${PUBLIC_FOLDER}/${FAVICON_SOURCE} and its source`);
  });
});
