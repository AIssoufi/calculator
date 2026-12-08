import { KEY_IDS, OPERATORS } from '../calculator/constants';
import type { Digit, KeyId } from '../calculator/types';
import type { GuestRole, JoinIntent, ParticipantColor } from './types';

/** The ten digits, from `0` to `9`. */
const DIGITS: readonly Digit[] = Object.freeze(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);

/**
 * The identifier of each of the 19 keys of the keypad, which a session accepts in a key press:
 * the ten digits, the four operators, then the decimal point, `=`, `±`, `%` and the clear key.
 * It lives with the sessions, not with the calculator: the build keeps a list computed at load in
 * any script that imports its module, and the solo calculator loads none of the session code.
 */
export const SESSION_KEY_IDS: readonly KeyId[] = Object.freeze([
  ...DIGITS.map(digit => `${KEY_IDS.digitPrefix}${digit}` as const),
  ...Object.values(OPERATORS).map(operator => `${KEY_IDS.operatorPrefix}${operator}` as const),
  KEY_IDS.decimalPoint,
  KEY_IDS.equals,
  KEY_IDS.toggleSign,
  KEY_IDS.percent,
  KEY_IDS.clear
]);

/** Most participants of a session, the host included (decision 0016). */
export const MAX_PARTICIPANTS = 4;

/** Color of the host (Q17). */
export const HOST_COLOR: ParticipantColor = 'ink';

/** Colors of the guests, the first free one going to each guest who arrives (Q17). */
export const GUEST_COLORS: readonly ParticipantColor[] = Object.freeze([
  'peer-1',
  'peer-2',
  'peer-3'
]);

/** What the guests may do when the host has not chosen yet: « Peuvent calculer », as Invite shows. */
export const DEFAULT_GUEST_ROLE: GuestRole = 'calculate';

/** The roles a host may give the guests. */
export const GUEST_ROLES: readonly GuestRole[] = Object.freeze(['calculate', 'watch']);

/** The ways a browser may enter a session. */
export const JOIN_INTENTS: readonly JoinIntent[] = Object.freeze(['create', 'join', 'resume']);

/** How long a session keeps the seat of a participant whose connection dropped (decision 0016). */
export const SEAT_KEPT_MS = 60_000;

/** How long a session stays open without a key, a cursor or a new participant (decision 0016). */
export const INACTIVITY_CLOSE_MS = 30 * 60_000;

/**
 * Most characters of a first name, which labels a cursor and fits on one line of the list of
 * participants.
 */
export const MAX_NAME_LENGTH = 30;

/**
 * A random identifier of 128 bits written in 22 characters of base64url: the identifier of a
 * session, which is also the secret of its invitation link (`/s/<id>`), and the secret that a
 * browser keeps for its seat.
 */
export const RANDOM_ID_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/**
 * Most characters of a message that a browser sends; the longest, a hello with a first name of
 * {@link MAX_NAME_LENGTH} characters, takes about 150. A session refuses a longer one unread.
 */
export const MAX_CLIENT_MESSAGE_LENGTH = 512;

/** Where a browser opens the WebSocket of a session: `/session/<id>`. */
export const SESSION_SOCKET_PATH_PREFIX = '/session/';

/**
 * Text that a browser may send at any time to check that its connection is alive, which the
 * session answers with {@link HEARTBEAT_RESPONSE} without waking up.
 */
export const HEARTBEAT_REQUEST = 'ping';

/** Answer of the session to {@link HEARTBEAT_REQUEST}. */
export const HEARTBEAT_RESPONSE = 'pong';
