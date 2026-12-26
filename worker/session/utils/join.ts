import { calculatorSlice } from '../../../src/features/calculator/calculatorSlice';
import { DEFAULT_GUEST_ROLE, MAX_PARTICIPANTS } from '../../../src/features/session/constants';
import { HOST_COLOR } from '../../../src/features/session/participantColors';
import type {
  ClosedMessage,
  HelloMessage,
  PreviewMessage
} from '../../../src/features/session/types';
import type { Outcome, OpenSession, Seat, StoredSession } from '../types';
import { deliverParticipants, getHostName, pickGuestColor, toParticipants } from './participants';

/** Parameters of {@link joinSession}. */
export interface JoinSessionParams {
  /** The session as stored, or `null` when none was created at this link or it was deleted. */
  session: StoredSession | null;
  /** The hello of the browser. */
  hello: HelloMessage;
  /** Identifier that the participant gets if they take a new seat. */
  newParticipantId: string;
}

/** What a hello gives. */
export type JoinResult =
  /** The browser took a seat, as the participant `participantId`. */
  | { status: 'joined'; participantId: string; outcome: Outcome }
  /** The browser has no seat, for the reason of the message, which it gets before its closing. */
  | { status: 'refused'; refusal: ClosedMessage };

/** Parameters of {@link welcome}. */
interface WelcomeParams {
  /** The session after the hello. */
  session: OpenSession;
  /** The participant who entered it. */
  participantId: string;
}

/** Parameters of {@link resumeSeat}. */
interface ResumeSeatParams {
  /** The session. */
  session: OpenSession;
  /** The seat that the browser held. */
  seat: Seat;
}

/** Gives a refusal for a reason. */
const refuse = (refusal: ClosedMessage): JoinResult => ({ status: 'refused', refusal });

/**
 * Lets a participant in: the session as they find it for them, and the new list of participants
 * for the others.
 */
const welcome = ({ session, participantId }: WelcomeParams): JoinResult => ({
  status: 'joined',
  participantId,
  outcome: {
    session,
    deliveries: [
      {
        to: [participantId],
        message: {
          type: 'welcome',
          you: participantId,
          calculator: session.calculator,
          participants: toParticipants(session.seats),
          guestRole: session.guestRole
        }
      },
      ...deliverParticipants({ session, except: participantId })
    ],
    closing: []
  }
});

/** Creates a session, with its host and a calculator at rest. */
const createSession = ({ hello, newParticipantId }: JoinSessionParams): JoinResult => {
  const host: Seat = {
    id: newParticipantId,
    secret: hello.secret,
    name: hello.name,
    color: HOST_COLOR,
    isHost: true,
    disconnectedAt: null
  };
  const session: OpenSession = {
    status: 'open',
    calculator: calculatorSlice.getInitialState(),
    seats: [host],
    guestRole: DEFAULT_GUEST_ROLE,
    removedSecrets: []
  };

  return welcome({ session, participantId: host.id });
};

/** Gives a returning participant their seat back, with its color and its role. */
const resumeSeat = ({ session, seat }: ResumeSeatParams): JoinResult => {
  const seats = session.seats.map(other =>
    other === seat ? { ...other, disconnectedAt: null } : other
  );

  return welcome({ session: { ...session, seats }, participantId: seat.id });
};

/**
 * Shows a session to a browser before it enters, for the page « Rejoindre »: its participants
 * while it runs, or why no browser can enter it, as a hello with the intent `join` would read it.
 * The browser takes no seat, and the session changes nothing.
 *
 * @param session - The session as stored, or `null` when none runs at this link.
 * @returns The preview, or the message that closes the connection: `unknown` at a link where no
 * session runs, the reason and the first name of the host of a session that ended or closed.
 * @example
 * peekSession(null); // { type: 'closed', reason: 'unknown' }
 */
export const peekSession = (session: StoredSession | null): PreviewMessage | ClosedMessage => {
  if (session === null) {
    return { type: 'closed', reason: 'unknown' };
  }

  if (session.status === 'closed') {
    return { type: 'closed', reason: session.reason, hostName: session.hostName };
  }

  return { type: 'preview', participants: toParticipants(session.seats) };
};

/**
 * Lets a browser into a session, or refuses it (decision 0016):
 * - a browser that held a seat, whose secret the session knows, takes it back, with its color and
 *   its role, whatever its intent; the host keeps their seat as long as the session lives;
 * - `create` opens a session at a link where none runs, with the browser as its host, in `ink`;
 * - `join` takes the first free guest color, `peer-1` to `peer-3`, while fewer than four seats are
 *   taken;
 * - `resume` takes nothing else: a browser that lost its seat reads `disconnected`.
 *
 * A session that ended or closed refuses every browser with its reason and the first name of its
 * host; a link where no session runs refuses `join` and `resume` as `unknown`; a removed browser
 * reads `removed`; a fifth one `full`.
 *
 * @param params - The session, the hello, and the identifier of a new seat.
 * @returns The seat of the participant and what their arrival sends, or the refusal.
 */
export const joinSession = (params: JoinSessionParams): JoinResult => {
  const { session, hello } = params;

  if (session === null) {
    return hello.intent === 'create'
      ? createSession(params)
      : refuse({ type: 'closed', reason: 'unknown' });
  }

  if (session.status === 'closed') {
    return refuse({ type: 'closed', reason: session.reason, hostName: session.hostName });
  }

  const seat = session.seats.find(({ secret }) => secret === hello.secret);

  if (seat) {
    return resumeSeat({ session, seat });
  }

  if (session.removedSecrets.includes(hello.secret)) {
    return refuse({ type: 'closed', reason: 'removed', hostName: getHostName(session) });
  }

  if (hello.intent === 'resume') {
    return refuse({ type: 'closed', reason: 'disconnected' });
  }

  const color = pickGuestColor(session.seats);
  const isFull = session.seats.length >= MAX_PARTICIPANTS || color === null;

  if (isFull) {
    return refuse({ type: 'closed', reason: 'full' });
  }

  const guest: Seat = {
    id: params.newParticipantId,
    secret: hello.secret,
    name: hello.name,
    color,
    isHost: false,
    disconnectedAt: null
  };

  return welcome({
    session: { ...session, seats: [...session.seats, guest] },
    participantId: guest.id
  });
};
