// Renders the icons of the app from the designer's SVG sources, in the Chromium of Playwright: the
// glow of the bars is an SVG filter, which a real browser draws as the design tool does. Each
// source opens alone, at the size of its icon, and is captured on a transparent background, so the
// rounded tile keeps transparent corners and the full-bleed square stays opaque. Each capture is
// compressed again without loss at the best level of zlib, the same pixels about a fifth lighter
// than Chromium writes them. The favicon goes into an ICO file of one PNG image, and its SVG
// source is copied as it is. Each file is written into public/, which the site serves, and next to
// its source in docs/design/refonte-neon/icones/, so that both stay identical;
// `scripts/icons/icons.spec.mjs` checks them and their budget. Run it from the root of the
// repository after a change of a source: its output is the same, byte for byte, at each run.
// Usage: node scripts/icons/render-icons.mjs
import { chromium } from '@playwright/test';
import { copyFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  FAVICON_ICO_NAME,
  FAVICON_SIZE,
  FAVICON_SOURCE,
  ICON_SCALE,
  PNG_ICONS,
  PUBLIC_FOLDER,
  SOURCES_FOLDER
} from './constants.mjs';
import { wrapPngInIco } from './ico.mjs';
import { recompressPng } from './png.mjs';

/**
 * Opens an SVG source alone in the page, filling a square of the size of the icon, and captures
 * it with the transparent parts of the source kept transparent, compressed again without loss.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page of the browser.
 * @param {string} params.source Name of the source in SOURCES_FOLDER.
 * @param {number} params.size Side of the icon, in pixels.
 * @returns {Promise<Buffer>} The bytes of the PNG image.
 */
const renderSource = async ({ page, source, size }) => {
  await page.setViewportSize({ width: size, height: size });
  await page.goto(pathToFileURL(path.resolve(SOURCES_FOLDER, source)).href);

  return recompressPng(await page.screenshot({ omitBackground: true }));
};

/**
 * Writes an icon into the public folder and next to its source, and says its weight.
 *
 * @param {object} params
 * @param {string} params.name Name of the file in both folders.
 * @param {Buffer} params.bytes Content of the file.
 */
const writeIcon = async ({ name, bytes }) => {
  for (const folder of [PUBLIC_FOLDER, SOURCES_FOLDER]) {
    await writeFile(path.join(folder, name), bytes);
  }

  console.log(`${name}: ${bytes.length} bytes`);
};

const browser = await chromium.launch();

try {
  const page = await browser.newPage({ deviceScaleFactor: ICON_SCALE });

  for (const { source, name, size } of PNG_ICONS) {
    await writeIcon({ name, bytes: await renderSource({ page, source, size }) });
  }

  const faviconPng = await renderSource({ page, source: FAVICON_SOURCE, size: FAVICON_SIZE });

  await writeIcon({ name: FAVICON_ICO_NAME, bytes: wrapPngInIco(faviconPng) });
} finally {
  await browser.close();
}

await copyFile(path.join(SOURCES_FOLDER, FAVICON_SOURCE), path.join(PUBLIC_FOLDER, FAVICON_SOURCE));
console.log(`${FAVICON_SOURCE}: copied from ${SOURCES_FOLDER}`);
