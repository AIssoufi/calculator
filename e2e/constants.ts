/** The laptop of the visual tests, at which the tests of the focus and of forced colors run. */
export const LAPTOP_VIEWPORT = { width: 1280, height: 800 };

/**
 * The desktop of the captures, higher than `bp-tall`, where the screen shows the chip
 * « Ajouter une note ».
 */
export const DESKTOP_VIEWPORT = { width: 1520, height: 972 };

/** A small phone, lower than `bp-tall`, which shows no chip « Ajouter une note » (J93). */
export const SMALL_PHONE_VIEWPORT = { width: 375, height: 667 };

/**
 * The four widths of the visual tests (journal J11 of `docs/design/refonte-neon/ECARTS.md`): a
 * phone, a tablet, a laptop and the desktop of the captures. The specs of `e2e/` check the pages
 * at these screen sizes.
 */
export const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  LAPTOP_VIEWPORT,
  DESKTOP_VIEWPORT
];

/**
 * Laptop windows lower than `bp-tall` (836px), where desktop and tablet tighten (question Q33 of
 * `docs/design/refonte-neon/ECARTS.md`): a browser on screens of 1366 × 768 and 1280 × 720, and
 * a small laptop.
 */
export const LAPTOP_WINDOW_VIEWPORTS = [
  { width: 1366, height: 657 },
  { width: 1280, height: 633 },
  { width: 1024, height: 600 }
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

/**
 * `bp-tall` of the tokens: below this height, the screen of a laptop window keeps the height of its
 * content (question Q42), and no window shows the chip « Ajouter une note » (journal J93).
 */
export const BP_TALL = 836;
