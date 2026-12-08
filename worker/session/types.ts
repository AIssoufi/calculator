import type { CalculatorSliceState } from '../../src/features/calculator/calculatorSlice';
import type { GuestRole, ParticipantColor, ServerMessage } from '../../src/features/session/types';

/** The seat of a participant, as the session keeps it. */
export interface Seat {
  /** Identifier that the others see. */
  id: string;
  /** Secret of the browser of the participant, which takes the seat back after a drop. */
  secret: string;
  /** First name. */
  name: string;
  /** Color, global to the session. */
  color: ParticipantColor;
  /** Whether the participant created the session. */
  isHost: boolean;
  /**
   * When the connection of the participant dropped, in milliseconds since the epoch, or `null`
   * while it is open. A guest gets the seat back within `SEAT_KEPT_MS`; the host keeps it
   * as long as the session lives.
   */
  disconnectedAt: number | null;
}

/** A session that runs. */
export interface OpenSession {
  /** Status of the session. */
  status: 'open';
  /** State of the shared calculator: the engine and the expression above the result. */
  calculator: CalculatorSliceState;
  /** Seats, in order of arrival, the host first. */
  seats: Seat[];
  /** What the guests may do. */
  guestRole: GuestRole;
  /** Secrets of the browsers that the host removed, which cannot come back. */
  removedSecrets: string[];
}

/** A session that the host ended or that closed after 30 minutes without activity. */
export interface ClosedSession {
  /** Status of the session. */
  status: 'closed';
  /** Why it closed. */
  reason: 'ended' | 'inactive';
  /** First name of its host, which the page of a guest who comes later names. */
  hostName: string;
  /** When it closed, in milliseconds since the epoch. */
  closedAt: number;
}

/** What a session keeps in its storage. */
export type StoredSession = OpenSession | ClosedSession;

/** A message to send to some participants. */
export interface Delivery {
  /** Identifiers of the participants; those not connected get nothing. */
  to: readonly string[];
  /** The message. */
  message: ServerMessage;
}

/** What an event does to a session: its next state, and the messages and closings it sends. */
export interface Outcome {
  /** The session after the event, or `null` once it has nothing left to keep. */
  session: StoredSession | null;
  /** Messages to send, in order. */
  deliveries: Delivery[];
  /** Participants whose connection closes, once the messages are sent. */
  closing: string[];
}
