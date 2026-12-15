// Renders drawn images of the README from the HTML sources of the designer, in Chromium: the frame
// `#c` of each source at twice its density, written to `docs/readme/` and to the images of the
// target README of the designer.
//
// Usage: node scripts/readme/render-designer-images.mjs <name>...
// where each name is a source of docs/design/refonte-neon/readme/sources/ without `.html`, such as
// `numbers evolution`.

import { chromium } from '@playwright/test';
import { copyFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  DESIGNER_IMAGE_SCALE,
  DESIGNER_IMAGES_FOLDER,
  DESIGNER_SOURCES_FOLDER,
  README_IMAGES_FOLDER
} from './constants.mjs';

const names = process.argv.slice(2);

if (names.length === 0) {
  console.error('Name the sources to render, such as: numbers evolution');
  process.exit(1);
}

const browser = await chromium.launch();

try {
  const page = await browser.newPage({ deviceScaleFactor: DESIGNER_IMAGE_SCALE });

  for (const name of names) {
    const source = path.resolve(DESIGNER_SOURCES_FOLDER, `${name}.html`);
    const image = path.join(README_IMAGES_FOLDER, `${name}.png`);

    await page.goto(pathToFileURL(source).href);
    await page.evaluate('document.fonts.ready');
    await page.locator('#c').screenshot({ path: image });
    await copyFile(image, path.join(DESIGNER_IMAGES_FOLDER, `${name}.png`));
    console.log(`${image}: ${(await stat(image)).size} bytes`);
  }
} finally {
  await browser.close();
}
