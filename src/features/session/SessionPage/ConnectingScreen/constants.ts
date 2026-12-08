/** Title while the session is looked at, before its host is known. */
export const ANONYMOUS_CONNECTING_TITLE = 'Connexion à la session…';

/** Banner of a slow attempt (Connecting mockup). */
export const SLOW_TEXT = "Ça prend plus de temps que d'habitude. Votre connexion semble lente.";

/** Button that gives the attempt up for the solo calculator. */
export const SOLO_WHILE_WAITING_LABEL = 'Calculer seul en attendant';

/** Link that gives the attempt up. */
export const CANCEL_LABEL = 'Annuler';

/** First letters of a first name before which French elides « de » into « d' ». */
export const ELISION_PATTERN = /^[aeiouyhàâäéèêëîïôöùûüœæ]/i;

/**
 * Outline of the signal of the slow banner, the low bar alone: the three high ones are faded
 * (Lucide « signal-low », as the Connecting mockup draws it).
 */
export const SIGNAL_LOW_ICON_PATH = 'M2 20h.01M7 20v-4';

/** The three high bars of the signal, faded. */
export const SIGNAL_HIGH_ICON_PATH = 'M12 20v-8M17 20V8M22 4v16';

/** Side of the square the outlines of the icons are drawn in. */
export const ICON_VIEW_BOX = '0 0 24 24';

/** Token of the time between two rings of the Connecting mockup, the period of the shimmers. */
export const PULSE_PERIOD_TOKEN = '--dur-shimmer';

/** Token of the second color of the rings, the violet of the first guest. */
export const PULSE_SECOND_COLOR_TOKEN = '--peer-1';
