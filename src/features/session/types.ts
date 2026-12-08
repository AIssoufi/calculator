import type { CalculatorSliceState } from '../calculator/calculatorSlice';
import type { KeyId } from '../calculator/types';
import type { RecordedCalculation } from '../history/types';

/**
 * What the guests of a session may do, as the host chooses it in Inviter: « Peuvent calculer »
 * (`calculate`) or « Peuvent regarder » (`watch`), whose keys the session refuses. The host always
 * calculates.
 */
export type GuestRole = 'calculate' | 'watch';

/**
 * Color of a participant, a token of the design system, global to the session (Q17): the host in
 * `ink`, the guests in `peer-1` to `peer-3` in order of arrival.
 */
export type ParticipantColor = 'ink' | 'peer-1' | 'peer-2' | 'peer-3';

/**
 * How a browser enters a session: `create` opens it as its host, `join` takes a seat with the
 * invitation link, and `resume` takes back the seat the browser held before a dropped connection,
 * and nothing else.
 */
export type JoinIntent = 'create' | 'join' | 'resume';

/**
 * Why a session refuses a browser or closes its connection, which the page `ErrorSession` shows:
 * - `unknown`: no session at this link (« Cette session n'existe plus »);
 * - `full`: four participants already (« La session est complète »);
 * - `ended`: the host ended the session (« Cette session est terminée »);
 * - `inactive`: closed after 30 minutes without a key or a cursor (« Cette session s'est fermée »);
 * - `removed`: the host removed this participant (« Adam vous a retiré de la session »);
 * - `disconnected`: the seat of this browser was given up, 60 seconds after its connection
 *   dropped (« Vous avez été déconnecté de la session »);
 * - `unavailable`: the sessions cannot run for now, such as when the Durable Objects used up a
 *   daily limit of the Workers Free plan, until `retryAt` when it is known.
 */
export type SessionClosedReason =
  'unknown' | 'full' | 'ended' | 'inactive' | 'removed' | 'disconnected' | 'unavailable';

/**
 * Where the pointer of a participant is over the calculator, in fractions of its width and its
 * height from its top left corner, so that screens of different sizes agree (decision 0016).
 */
export interface CursorPosition {
  /** From 0, the left edge, to 1, the right edge. */
  x: number;
  /** From 0, the top edge, to 1, the bottom edge. */
  y: number;
}

/** A participant of a session, as every participant sees them. */
export interface Participant {
  /**
   * Identifier that the session gives the participant and shows to the others; never the secret
   * that the browser of the participant keeps.
   */
  id: string;
  /** First name, which labels the cursor and the avatar of the participant. */
  name: string;
  /** Color of the cursor, the keys and the particles of the participant. */
  color: ParticipantColor;
  /** Whether the participant created the session: the host can remove a guest or end it. */
  isHost: boolean;
  /** Whether the participant is connected; `false` while the session keeps a dropped seat. */
  isConnected: boolean;
}

/** The first message of a browser, which enters the session. */
export interface HelloMessage {
  /** Type of the message. */
  type: 'hello';
  /** How the browser enters the session. */
  intent: JoinIntent;
  /**
   * Random identifier that the browser keeps, which gives its seat back after a dropped
   * connection; the session never shows it to anyone.
   */
  secret: string;
  /** First name of the participant, trimmed, with its spaces collapsed. */
  name: string;
}

/**
 * A look at the session before entering it, which the page « Rejoindre » sends to name who invites
 * and who is there. A browser sends it before its hello, never after.
 */
export interface PeekMessage {
  /** Type of the message. */
  type: 'peek';
}

/** A key pressed by the participant, which the session applies to the shared calculator. */
export interface KeyMessage {
  /** Type of the message. */
  type: 'key';
  /** Identifier of the key. */
  key: KeyId;
}

/** A move of the pointer of the participant, which the session relays to the others. */
export interface CursorMessage {
  /** Type of the message. */
  type: 'cursor';
  /** Where the pointer is, or `null` once it left the calculator or the tab is hidden. */
  position: CursorPosition | null;
}

/** The choice of the host for the guests, in Inviter. */
export interface GuestRoleMessage {
  /** Type of the message. */
  type: 'guestRole';
  /** What the guests may do. */
  role: GuestRole;
}

/** « Retirer », by the host. */
export interface RemoveMessage {
  /** Type of the message. */
  type: 'remove';
  /** Identifier of the guest to remove. */
  participantId: string;
}

/** « Terminer la session pour tout le monde », by the host. */
export interface EndMessage {
  /** Type of the message. */
  type: 'end';
}

/** A participant who leaves the session on purpose, whose seat is given up at once. */
export interface LeaveMessage {
  /** Type of the message. */
  type: 'leave';
}

/**
 * A new first name for the participant who sends it, such as the host who changes « Votre prénom,
 * vu par les invités » in Inviter once the session runs.
 */
export interface RenameMessage {
  /** Type of the message. */
  type: 'rename';
  /** The new first name, trimmed, with its spaces collapsed. */
  name: string;
}

/** A message that a browser sends to its session. */
export type ClientMessage =
  | HelloMessage
  | PeekMessage
  | KeyMessage
  | CursorMessage
  | GuestRoleMessage
  | RemoveMessage
  | EndMessage
  | LeaveMessage
  | RenameMessage;

/** The session as a browser finds it on entering it. */
export interface WelcomeMessage {
  /** Type of the message. */
  type: 'welcome';
  /** Identifier of the participant that this browser is. */
  you: string;
  /** State of the shared calculator. */
  calculator: CalculatorSliceState;
  /** Participants, in order of arrival, this one included. */
  participants: Participant[];
  /** What the guests may do. */
  guestRole: GuestRole;
}

/**
 * The session as a browser sees it before entering it, the answer to a peek of a session that
 * runs: the page « Rejoindre » names its host and the participants, and a session whose four seats
 * are taken shows « La session est complète » at once. A session that does not run answers with
 * its {@link ClosedMessage} instead.
 */
export interface PreviewMessage {
  /** Type of the message. */
  type: 'preview';
  /** Participants, in order of arrival, the host first, those whose seat waits for them included. */
  participants: Participant[];
}

/** The new state of the calculator, after a key that a participant pressed. */
export interface StateMessage {
  /** Type of the message. */
  type: 'state';
  /** State of the shared calculator. */
  calculator: CalculatorSliceState;
  /** Identifier of the key, whose effects play in the color of the participant who pressed it. */
  key: KeyId;
  /** Identifier of that participant. */
  by: string;
}

/**
 * A calculation that a press of `=` completed, which each participant writes into their own
 * history (decision 0016).
 */
export interface ResultMessage {
  /** Type of the message. */
  type: 'result';
  /** The calculation, as the history records it. */
  calculation: RecordedCalculation;
  /** Identifier of the participant who pressed `=`, whose initial the history shows. */
  by: string;
}

/** A key of this participant that the session refused: their key shakes and returns to rest. */
export interface RefusedMessage {
  /** Type of the message. */
  type: 'refused';
  /** Identifier of the key. */
  key: KeyId;
}

/** The participants and the role of the guests, after any change of either. */
export interface ParticipantsMessage {
  /** Type of the message. */
  type: 'participants';
  /** Participants, in order of arrival. */
  participants: Participant[];
  /** What the guests may do. */
  guestRole: GuestRole;
}

/** A move of the pointer of another participant. */
export interface PeerCursorMessage {
  /** Type of the message. */
  type: 'cursor';
  /** Identifier of the participant. */
  participantId: string;
  /** Where their pointer is, or `null` once it left the calculator or their tab is hidden. */
  position: CursorPosition | null;
}

/** Why the session refused this browser or closed its connection, which closes right after. */
export interface ClosedMessage {
  /** Type of the message. */
  type: 'closed';
  /** Why. */
  reason: SessionClosedReason;
  /** First name of the host, which the page names (« Adam a terminé la session »), when known. */
  hostName?: string;
  /**
   * When the sessions should run again, in milliseconds since 1970 UTC, for the reason
   * `unavailable`: the next 00:00 UTC once a daily limit of the Workers Free plan is used up.
   * Absent when nobody knows.
   */
  retryAt?: number;
}

/** A message that a session sends to a browser. */
export type ServerMessage =
  | PreviewMessage
  | WelcomeMessage
  | StateMessage
  | ResultMessage
  | RefusedMessage
  | ParticipantsMessage
  | PeerCursorMessage
  | ClosedMessage;
