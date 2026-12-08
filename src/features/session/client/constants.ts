/**
 * Delay before a new attempt to reach the session after a dropped connection, as the banner says:
 * « Nouvelle tentative dans 5 s. » (Q5); the same delay separates the attempts to enter it.
 */
export const RETRY_DELAY_MS = 5_000;

/**
 * Time between two heartbeats of a connection that runs, through which a browser notices a
 * network gone silent, which closes no WebSocket by itself.
 */
export const HEARTBEAT_INTERVAL_MS = 15_000;

/** Time a heartbeat waits for any message of the session before the connection counts as lost. */
export const HEARTBEAT_TIMEOUT_MS = 5_000;

/**
 * Where the tab keeps its seat in a session, followed by the identifier of the session: the
 * secret of its browser, the first name it entered with and the first name of the host. It lives in
 * the storage of the tab, so that a reload takes the same seat back, while two tabs are two
 * participants.
 */
export const SEAT_STORAGE_KEY_PREFIX = 'calculator.session.';

/** Bytes of a random identifier: 128 bits, 22 characters of base64url. */
export const RANDOM_ID_BYTES = 16;

/** Toast of a key that the session refused, such as one of a guest who may only watch. */
export const REFUSED_KEY_TOAST = 'Touche non prise en compte';

/** Toast once the connection comes back: the screen shows the session again, nothing replayed. */
export const RECONNECTED_TOAST = 'Reconnecté · écran de la session repris';

/** Path of the solo calculator, where a participant who leaves the session goes. */
export const SOLO_PATH = '/';

/** `readyState` of a WebSocket whose connection is open (`WebSocket.OPEN`). */
export const SOCKET_OPEN = 1;

/**
 * Time a new attempt to reach the session after a dropped connection waits for its welcome before
 * it counts as failed, and the next one is planned: a WebSocket that never opens may wait minutes
 * for the network to give up.
 */
export const RECONNECT_TIMEOUT_MS = 10_000;

/** Class of a key that another participant pressed (`Presence` guideline). */
export const PEER_KEY_CLASS = 'is-peer';

/** CSS variable that gives a key pressed by another participant their color. */
export const PEER_COLOR_PROPERTY = '--peer';

/** Token of how long a key pressed by another participant stays lit: the time a key takes to rest. */
export const PEER_LIGHT_DURATION_TOKEN = '--dur-release';

/**
 * Class of a refused key while the effects are off or the system asks for less motion: the red
 * glow replaces the shake, as for an error (design system README, « Réglage Effets »).
 */
export const REFUSED_KEY_CLASS = 'is-refused';

/**
 * Shortest time between two points of the cursor of this browser sent to the session: 10 a
 * second at most, while the pointer moves (decision 0016), the main cost of a session on the free
 * plan.
 */
export const CURSOR_SEND_INTERVAL_MS = 100;

/**
 * Time without a move after which the cursor of another participant shows as away, `is-away` and
 * « Sarah · inactif » (design system README, « Collaboration en direct »).
 */
export const CURSOR_AWAY_DELAY_MS = 5_000;

/**
 * Class of the initial of another participant on the corner of the key they pressed, where no
 * cursor names them (`Presence` guideline, CollabMobile mockup).
 */
export const PEER_INITIAL_CLASS = 'e-key__peer-initial';
