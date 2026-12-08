import { expect, test, type Page } from '@playwright/test';
import { readTokenColor } from './utils';

// The background of the page in the neon design (« Fond de page » in the README of the design
// system): the color `bg-000` under the ambient dust, which replaced the photo `bg.jpg` that a
// 1280px window stretched about twice its size (CALC-35). A color stays sharp at any width, and the
// canvases of the particles draw at the pixel ratio of the screen.

// The windows of the ticket, a laptop and a large desktop, on a display of two device pixels per
// CSS pixel, where a stretched image turns soft first.
const SHARP_VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 }
];
const RETINA_SCALE = 2;

// The token of the page background, and the value of `background-image` without any image.
const BACKGROUND_TOKEN = '--bg-000';
const NO_IMAGE = 'none';

// Selector of the canvas of the ambient dust, which covers the page.
const AMBIENT_CANVAS = '.e-particles--ambient';

// The Playwright type of the requests of images: `<img>`, CSS backgrounds and image-set().
const IMAGE_RESOURCE_TYPE = 'image';

/** Size of the drawing buffer of a canvas, and of its box on the page in CSS pixels. */
interface CanvasSizes {
  /** Width of the drawing buffer, in device pixels. */
  bufferWidth: number;
  /** Height of the drawing buffer, in device pixels. */
  bufferHeight: number;
  /** Width of the box of the canvas, in CSS pixels. */
  boxWidth: number;
  /** Height of the box of the canvas, in CSS pixels. */
  boxHeight: number;
}

/**
 * Opens the calculator and returns the list that collects the URL of every image the page
 * requests, from its start.
 */
const openCalculator = async (page: Page) => {
  const imageUrls: string[] = [];

  page.on('request', request => {
    if (request.resourceType() === IMAGE_RESOURCE_TYPE) {
      imageUrls.push(request.url());
    }
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  return imageUrls;
};

/** Reads the `background-image` of the root and of the body of the page. */
const readBackgroundImages = (page: Page) =>
  page.evaluate(() => [
    getComputedStyle(document.documentElement).backgroundImage,
    getComputedStyle(document.body).backgroundImage
  ]);

/** Reads the drawing buffer and the box of the canvas of the ambient dust. */
const readAmbientCanvasSizes = (page: Page) =>
  page.locator(AMBIENT_CANVAS).evaluate((canvas: HTMLCanvasElement): CanvasSizes => {
    const box = canvas.getBoundingClientRect();

    return {
      bufferWidth: canvas.width,
      bufferHeight: canvas.height,
      boxWidth: box.width,
      boxHeight: box.height
    };
  });

for (const viewport of SHARP_VIEWPORTS) {
  test.describe(`at ${viewport.width} × ${viewport.height} on a 2x display`, () => {
    test.use({ viewport, deviceScaleFactor: RETINA_SCALE });

    test('paints the page in bg-000, without any image', async ({ page }) => {
      const imageUrls = await openCalculator(page);
      const backgroundColor = await readTokenColor({ page, token: BACKGROUND_TOKEN });

      await expect(page.locator('html')).toHaveCSS('background-color', backgroundColor);
      expect(await readBackgroundImages(page), 'the images of the root and the body').toEqual([
        NO_IMAGE,
        NO_IMAGE
      ]);
      expect(imageUrls, 'the images requested by the page').toEqual([]);
    });

    test('draws the ambient dust at the pixel ratio of the display', async ({ page }) => {
      await openCalculator(page);

      // The canvas covers the window, and sizes its drawing buffer once the effects start.
      await expect
        .poll(() => readAmbientCanvasSizes(page))
        .toEqual({
          bufferWidth: viewport.width * RETINA_SCALE,
          bufferHeight: viewport.height * RETINA_SCALE,
          boxWidth: viewport.width,
          boxHeight: viewport.height
        });
    });
  });
}
