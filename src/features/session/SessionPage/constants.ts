/** Start of the path of an invitation link, `/s/<id>`, which the main script routes too. */
export const SESSION_PAGE_PREFIX = '/s/';

/** Protocol of a page in HTTPS, whose WebSocket must be secure too. */
export const SECURE_PROTOCOL = 'https:';

/** Token of how long an attempt to reach a session waits before it shows as slow. */
export const SLOW_NETWORK_TOKEN = '--dur-slow-network';

/**
 * Token of how long the cursor of another participant stays still before it shows as away,
 * « Sarah · inactif » (design system README, « Collaboration en direct »).
 */
export const CURSOR_AWAY_TOKEN = '--dur-away';

/** Language of the lists of first names, « Adam, Sarah et Karim ». */
export const NAMES_LOCALE = 'fr';

/**
 * First letters of a first name before which French elides « de » into « d' », and « que » into
 * « qu' »: « la session d'Adam », « dès qu'Adam termine ».
 */
export const ELISION_PATTERN = /^[aeiouyhàâäéèêëîïôöùûüœæ]/i;

/** Label of the button that leaves the session (Collab mockup), and its name on a phone. */
export const LEAVE_SESSION_LABEL = 'Quitter la session';

/** Outline of the icon of « Quitter la session », Lucide « log-out », as in the Collab mockup. */
export const LOG_OUT_ICON_PATH = 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9';

/**
 * Media query of a device whose main pointer hovers, such as a mouse: its screen draws the cursors
 * of the others, which `RemoteCursors.css` hides elsewhere with `(hover: none)`.
 */
export const HOVER_QUERY = '(hover: hover)';
