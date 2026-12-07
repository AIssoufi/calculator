/** The laptop of the visual tests, at which the tests of the focus and of forced colors run. */
export const LAPTOP_VIEWPORT = { width: 1280, height: 800 };

/**
 * The desktop of the captures, higher than `bp-tall`, where the screen shows the chip
 * « Ajouter une note ».
 */
export const DESKTOP_VIEWPORT = { width: 1520, height: 972 };

/**
 * A small phone, lower than `bp-tall` but higher than `bp-tall-phone`, which shows the chip
 * « Ajouter une note » (question Q51).
 */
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

/**
 * Windows on each side of the sizes where the chip « Ajouter une note » shows (question Q51): a
 * phone in portrait just at and just under `bp-tall-phone` (650px) high, and windows just at and
 * just over `bp-compact` (600px) wide, just under `bp-tall` high.
 */
export const CHIP_EDGE_VIEWPORTS = [
  { width: 390, height: 650 },
  { width: 390, height: 649 },
  { width: 600, height: 835 },
  { width: 601, height: 835 }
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

/** `bp-compact` of the tokens: from this width down, the page takes the layout of a phone. */
export const BP_COMPACT = 600;

/**
 * `bp-tall` of the tokens: below this height, the screen of a laptop window keeps the height of its
 * content (question Q42), and shows no chip « Ajouter une note » (question Q51).
 */
export const BP_TALL = 836;

/**
 * `bp-tall-phone` of the tokens: below this height, a phone shows no chip « Ajouter une note »
 * (question Q51).
 */
export const BP_TALL_PHONE = 650;

/**
 * `bp-short` of the tokens: from this height down, the page takes the layout of a phone in
 * landscape.
 */
export const BP_SHORT = 500;

/** `bp-wide` of the tokens: wider than this, the history is a panel beside the body. */
export const BP_WIDE = 960;

/** The chunk of the content of the history, which the build names after its component. */
export const HISTORY_CHUNK_PATTERN = /\/assets\/HistoryContent-[^/]+\.js$/;

/**
 * Text of the toast « Historique indisponible · Recharger » (answer to Q48), its action included,
 * as `toHaveText` reads it.
 */
export const UNAVAILABLE_TOAST_TEXT = 'Historique indisponibleRecharger';

/** Key of the local storage under which the app keeps the history (`HISTORY_STORAGE_KEY`). */
export const HISTORY_STORAGE_KEY = 'calculator.history';

/** Address of the calculation of the Share mockup, `1250 × 12 %` with its note, as a link. */
export const SHARED_VAT_ADDRESS = '/?c=1250x12%25&n=TVA+facture+Dupont';

/** Accessible name of the card of a shared calculation, a `section`. */
export const SHARED_CARD_NAME = 'Calcul partagé';
