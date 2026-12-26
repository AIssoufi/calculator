import { GUEST_COLORS } from '../../../src/features/session/participantColors';
import type {
  Participant,
  ParticipantColor,
  ParticipantsMessage
} from '../../../src/features/session/types';
import type { Delivery, OpenSession, Seat } from '../types';

/** Parameters of {@link getConnectedIds} and {@link deliverParticipants}. */
interface AudienceParams {
  /** The session. */
  session: OpenSession;
  /** A participant left out, such as the one whose cursor is relayed. */
  except?: string;
}

/** Parameters of {@link findSeat}. */
interface FindSeatParams {
  /** The session. */
  session: OpenSession;
  /** Identifier of the participant. */
  participantId: string;
}

/**
 * Gives the participants of a session as every participant sees them, without their secrets.
 *
 * @param seats - The seats of the session, in order of arrival.
 * @returns The participants, in the same order.
 */
export const toParticipants = (seats: readonly Seat[]): Participant[] =>
  seats.map(({ id, name, color, isHost, disconnectedAt }) => ({
    id,
    name,
    color,
    isHost,
    isConnected: disconnectedAt === null
  }));

/**
 * Gives the participants of a session whose connection is open, to whom a message goes.
 *
 * @returns Their identifiers, in order of arrival.
 */
export const getConnectedIds = ({ session, except }: AudienceParams): string[] => {
  const isInAudience = (seat: Seat) => seat.disconnectedAt === null && seat.id !== except;

  return session.seats.filter(isInAudience).map(seat => seat.id);
};

/**
 * Finds the seat of a participant.
 *
 * @returns The seat, or `undefined` for a participant who has none, such as a removed one.
 */
export const findSeat = ({ session, participantId }: FindSeatParams): Seat | undefined =>
  session.seats.find(seat => seat.id === participantId);

/**
 * Gives the first name of the host of a session.
 *
 * @param session - The session.
 * @returns The first name, or `''` in a session that lost its host, which never happens.
 */
export const getHostName = (session: OpenSession): string =>
  session.seats.find(seat => seat.isHost)?.name ?? '';

/**
 * Gives the color of the next guest: the first of `peer-1` to `peer-3` that no seat holds.
 *
 * @param seats - The seats of the session.
 * @returns The color, or `null` when every guest color is taken.
 * @example
 * pickGuestColor([host]); // 'peer-1'
 * pickGuestColor([host, { color: 'peer-2' }]); // 'peer-1'
 */
export const pickGuestColor = (seats: readonly Seat[]): ParticipantColor | null =>
  GUEST_COLORS.find(color => seats.every(seat => seat.color !== color)) ?? null;

/**
 * Builds the message of the participants and the role of the guests, for the connected
 * participants but one.
 *
 * @returns The delivery, or none when no one else is connected.
 */
export const deliverParticipants = ({ session, except }: AudienceParams): Delivery[] => {
  const to = getConnectedIds({ session, except });
  const message: ParticipantsMessage = {
    type: 'participants',
    participants: toParticipants(session.seats),
    guestRole: session.guestRole
  };

  return to.length > 0 ? [{ to, message }] : [];
};
