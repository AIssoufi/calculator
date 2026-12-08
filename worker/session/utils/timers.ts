import { INACTIVITY_CLOSE_MS, SEAT_KEPT_MS } from '../../../src/features/session/constants';
import { CLOSED_SESSION_KEPT_MS } from '../constants';
import type { Delivery, OpenSession, Outcome, Seat, StoredSession } from '../types';
import { deliverParticipants, getConnectedIds, getHostName } from './participants';

/** Parameters of {@link reconcileConnections}. */
export interface ReconcileConnectionsParams {
  /** The session, which runs. */
  session: OpenSession;
  /** Participants whose connection is open. */
  connectedIds: ReadonlySet<string>;
  /** The time, in milliseconds since the epoch. */
  now: number;
}

/** Parameters of {@link getNextAlarmAt}. */
export interface GetNextAlarmAtParams {
  /** The session as stored, or `null` when there is none. */
  session: StoredSession | null;
  /** When a participant last pressed a key, moved their cursor or entered the session. */
  lastActivityAt: number;
}

/** Parameters of {@link expireSession}. */
export interface ExpireSessionParams extends GetNextAlarmAtParams {
  /** The time, in milliseconds since the epoch. */
  now: number;
}

/** A seat that waits for its participant since their connection dropped. */
type WaitingSeat = Seat & { disconnectedAt: number };

/** Parameters of {@link isSeatExpired}. */
interface IsSeatExpiredParams {
  /** The seat. */
  seat: Seat;
  /** The time, in milliseconds since the epoch. */
  now: number;
}

/**
 * Tells whether a seat is one of a guest that waits for its participant: the seat of the host
 * waits as long as the session lives.
 */
const isWaitingGuestSeat = (seat: Seat): seat is WaitingSeat =>
  !seat.isHost && seat.disconnectedAt !== null;

/** Tells whether a guest lost their seat: their connection dropped {@link SEAT_KEPT_MS} ago. */
const isSeatExpired = ({ seat, now }: IsSeatExpiredParams): boolean =>
  isWaitingGuestSeat(seat) && now >= seat.disconnectedAt + SEAT_KEPT_MS;

/**
 * Brings the seats in line with the connections that are open: a seat whose connection closed,
 * or vanished when the session restarted, waits for its participant from now on; a seat whose
 * participant is connected again is taken. The others see the change.
 *
 * @returns The session, unchanged when every seat agrees with the connections.
 */
export const reconcileConnections = ({
  session,
  connectedIds,
  now
}: ReconcileConnectionsParams): Outcome => {
  let hasChanged = false;
  const seats = session.seats.map(seat => {
    const isConnected = connectedIds.has(seat.id);
    const wasConnected = seat.disconnectedAt === null;

    if (isConnected === wasConnected) {
      return seat;
    }

    hasChanged = true;

    return { ...seat, disconnectedAt: isConnected ? null : now };
  });

  if (!hasChanged) {
    return { session, deliveries: [], closing: [] };
  }

  const nextSession = { ...session, seats };

  return {
    session: nextSession,
    deliveries: deliverParticipants({ session: nextSession }),
    closing: []
  };
};

/**
 * Applies what time does to a session, when its alarm rings (decision 0016):
 * - a running session closes {@link INACTIVITY_CLOSE_MS} after its last activity: everyone reads
 *   « Cette session s'est fermée » and their connection closes;
 * - otherwise, a guest whose connection dropped {@link SEAT_KEPT_MS} ago loses their seat, and the
 *   others see it free;
 * - a closed session deletes everything {@link CLOSED_SESSION_KEPT_MS} after it closed.
 *
 * @returns The session after the time passed, and what it sends.
 */
export const expireSession = ({ session, lastActivityAt, now }: ExpireSessionParams): Outcome => {
  if (session === null) {
    return { session, deliveries: [], closing: [] };
  }

  if (session.status === 'closed') {
    const isForgotten = now >= session.closedAt + CLOSED_SESSION_KEPT_MS;

    return { session: isForgotten ? null : session, deliveries: [], closing: [] };
  }

  if (now >= lastActivityAt + INACTIVITY_CLOSE_MS) {
    const hostName = getHostName(session);
    const to = getConnectedIds({ session });

    const deliveries: Delivery[] =
      to.length > 0 ? [{ to, message: { type: 'closed', reason: 'inactive', hostName } }] : [];

    return {
      session: { status: 'closed', reason: 'inactive', hostName, closedAt: now },
      deliveries,
      closing: to
    };
  }

  const seats = session.seats.filter(seat => !isSeatExpired({ seat, now }));

  if (seats.length === session.seats.length) {
    return { session, deliveries: [], closing: [] };
  }

  const nextSession = { ...session, seats };

  return {
    session: nextSession,
    deliveries: deliverParticipants({ session: nextSession }),
    closing: []
  };
};

/**
 * Gives when the alarm of a session should ring next: when its first dropped guest loses their
 * seat, or when it closes for inactivity, whichever comes first; for a closed session, when it
 * deletes everything.
 *
 * @returns The time, in milliseconds since the epoch, or `null` when the session has none to keep.
 */
export const getNextAlarmAt = ({
  session,
  lastActivityAt
}: GetNextAlarmAtParams): number | null => {
  if (session === null) {
    return null;
  }

  if (session.status === 'closed') {
    return session.closedAt + CLOSED_SESSION_KEPT_MS;
  }

  const seatDeadlines = session.seats
    .filter(isWaitingGuestSeat)
    .map(seat => seat.disconnectedAt + SEAT_KEPT_MS);

  return Math.min(lastActivityAt + INACTIVITY_CLOSE_MS, ...seatDeadlines);
};
