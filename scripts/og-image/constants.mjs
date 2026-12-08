/**
 * The image of the link previews, which `index.html` names in `og:image`: the site serves the
 * public folder from its root, so this file answers at `/og-image.png`.
 */
export const OG_IMAGE_PATH = 'public/og-image.png';

/**
 * Size of the image, in pixels, which `og:image:width` and `og:image:height` declare: the large
 * card of the social networks, at a ratio of 1.91:1.
 */
export const OG_IMAGE_SIZE = Object.freeze({ width: 1200, height: 630 });

/** Address of the build that `pnpm preview` serves, captured when no address is given. */
export const DEFAULT_SITE_URL = 'http://localhost:4173/';

/** Accessible name of the region of the calculator, whose result shows once it is ready. */
export const CALCULATOR_NAME = 'Calculatrice';

/**
 * Keys typed before the capture: `1250 × 12 % =`, the calculation of the Share mockup, so that the
 * screen shows a result and the history panel a row.
 */
export const TYPED_KEYS = '1250*12%=';

/**
 * Time the page reads, so that the row of the history shows the same hour at each capture: 11:00
 * in Paris, the time of the calculation of the Share mockup.
 */
export const CAPTURE_TIME = '2026-12-07T11:00:00+01:00';

/** Language and time zone of the browser: the interface is in French. */
export const CAPTURE_LOCALE = 'fr-FR';
export const CAPTURE_TIMEZONE = 'Europe/Paris';

/**
 * How long the capture waits after `=` for its sweep and its sparks to fade: their longest life is
 * about 1,700 ms, with a margin.
 */
export const EFFECTS_SETTLE_MS = 2000;
