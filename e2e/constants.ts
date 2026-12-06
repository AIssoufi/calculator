/** The laptop of the visual tests, at which the tests of the focus and of forced colors run. */
export const LAPTOP_VIEWPORT = { width: 1280, height: 800 };

/**
 * The four widths of the visual tests (journal J11 of `docs/design/refonte-neon/ECARTS.md`): a
 * phone, a tablet, a laptop and the desktop of the captures. The specs of `e2e/` check the pages
 * at these screen sizes.
 */
export const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  LAPTOP_VIEWPORT,
  { width: 1520, height: 972 }
];

/** A phone in landscape, the size of the Landscape capture: below `bp-short` of height. */
export const LANDSCAPE_VIEWPORT = { width: 844, height: 390 };

/**
 * The narrowest phone the page holds, and the laptop of `VIEWPORTS` at 200 % zoom, which halves
 * its size in CSS pixels.
 */
export const NARROW_VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 640, height: 400 }
];

/** Accessible name of the region of the calculator, its body. */
export const CALCULATOR_NAME = 'Calculatrice';
