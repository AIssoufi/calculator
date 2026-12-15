import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { README_FILES, README_LOGOS } from './constants.mjs';
import { listLocalImages } from './utils.mjs';

const REPOSITORY_ROOT = join(import.meta.dirname, '..', '..');

/** The logo of the README: the dark one on the dark theme of GitHub, else the light one. */
const LOGO_BLOCK = `<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/logo-dark.svg">
    <img src="docs/readme/logo-light.svg" alt="Calculatrice" width="320">
  </picture>
</p>

<p align="center">
  <img src="docs/readme/banner.png"`;

const readRepositoryFile = file => readFileSync(join(REPOSITORY_ROOT, file));

for (const readme of README_FILES) {
  describe(readme, () => {
    const markdown = readRepositoryFile(readme).toString('utf8');

    it('opens on the logo, centred, 320px wide, one image per color scheme, above the banner', () => {
      assert.ok(markdown.startsWith(LOGO_BLOCK));
    });

    it('shows only images that exist in the repository', () => {
      const images = listLocalImages(markdown);
      const missing = images.filter(image => !existsSync(join(REPOSITORY_ROOT, image)));

      assert.ok(images.length > 0);
      assert.deepEqual(missing, []);
    });
  });
}

describe('the logo of the README', () => {
  for (const { copy, source } of README_LOGOS) {
    it(`${copy} is ${source}, unchanged`, () => {
      assert.ok(readRepositoryFile(copy).equals(readRepositoryFile(source)));
    });
  }
});
