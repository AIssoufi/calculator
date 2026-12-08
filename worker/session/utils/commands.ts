import calculatorReducer from '../../../src/features/calculator/calculatorSlice';
import { canClearEntry } from '../../../src/features/calculator/engine';
import { getKeyAction } from '../../../src/features/calculator/keyIds';
import type { KeyId } from '../../../src/features/calculator/types';
import { getRecordedCalculation } from '../../../src/features/history/utils/recording';
import type {
  ClientMessage,
  CursorPosition,
  GuestRole,
  HelloMessage,
  PeekMessage
} from '../../../src/features/session/types';
import type { Delivery, OpenSession, Outcome, Seat } from '../types';
import { deliverParticipants, findSeat, getConnectedIds } from './participants';

/** A message of a participant who already entered the session. */
export type Command = Exclude<ClientMessage, HelloMessage | PeekMessage>;

/** Parameters of {@link applyCommand}. */
export interface ApplyCommandParams {
  /** The session, which runs. */
  session: OpenSession;
  /** Identifier of the participant who sent the command, who has a seat. */
  participantId: string;
  /** The command. */
  command: Command;
  /** The time, in milliseconds since the epoch. */
  now: number;
}

/** Parameters of the handler of one command, with the seat of its sender. */
interface CommandParams<T> {
  /** The session. */
  session: OpenSession;
  /** The seat of the participant who sent the command. */
  seat: Seat;
  /** What the command carries. */
  value: T;
  /** The time, in milliseconds since the epoch. */
  now: number;
}

/** What a command does when it changes nothing and sends nothing. */
const unchanged = (session: OpenSession): Outcome => ({ session, deliveries: [], closing: [] });

/**
 * Applies a key with the reducer of the calculator, as the browser does alone, and sends the new
 * state to everyone, the participant who pressed it included; a `=` that completes a calculation
 * also sends it as a result, for each history. A guest who may only watch gets their key refused.
 */
const pressKey = ({ session, seat, value: key }: CommandParams<KeyId>): Outcome => {
  const canCalculate = seat.isHost || session.guestRole === 'calculate';

  if (!canCalculate) {
    return {
      session,
      deliveries: [{ to: [seat.id], message: { type: 'refused', key } }],
      closing: []
    };
  }

  const before = session.calculator;
  const action = getKeyAction({ keyId: key, canClearEntry: canClearEntry(before.engine) });
  const calculator = calculatorReducer(before, action);
  const nextSession = calculator === before ? session : { ...session, calculator };
  const to = getConnectedIds({ session });
  const calculation = getRecordedCalculation({
    before: before.engine,
    after: calculator.engine,
    expression: calculator.expression
  });
  const deliveries: Delivery[] = [{ to, message: { type: 'state', calculator, key, by: seat.id } }];

  if (calculation) {
    deliveries.push({ to, message: { type: 'result', calculation, by: seat.id } });
  }

  return { session: nextSession, deliveries, closing: [] };
};

/** Relays the cursor of a participant to the others, without keeping it. */
const moveCursor = ({ session, seat, value: position }: CommandParams<CursorPosition | null>) => {
  const to = getConnectedIds({ session, except: seat.id });
  const deliveries: Delivery[] =
    to.length > 0 ? [{ to, message: { type: 'cursor', participantId: seat.id, position } }] : [];

  return { session, deliveries, closing: [] };
};

/** Lets the host choose what the guests may do, and tells everyone. */
const chooseGuestRole = ({
  session,
  seat,
  value: guestRole
}: CommandParams<GuestRole>): Outcome => {
  const isChange = seat.isHost && guestRole !== session.guestRole;

  if (!isChange) {
    return unchanged(session);
  }

  const nextSession = { ...session, guestRole };

  return {
    session: nextSession,
    deliveries: deliverParticipants({ session: nextSession }),
    closing: []
  };
};

/**
 * Lets the host remove a guest, who reads « Adam vous a retiré de la session » and cannot come
 * back with the same browser; the others see the seat free.
 */
const removeGuest = ({ session, seat, value: participantId }: CommandParams<string>): Outcome => {
  const guest = findSeat({ session, participantId });
  const canRemove = seat.isHost && guest !== undefined && !guest.isHost;

  if (!canRemove) {
    return unchanged(session);
  }

  const nextSession: OpenSession = {
    ...session,
    seats: session.seats.filter(other => other !== guest),
    removedSecrets: [...session.removedSecrets, guest.secret]
  };
  const message = { type: 'closed', reason: 'removed', hostName: seat.name } as const;

  return {
    session: nextSession,
    deliveries: [{ to: [guest.id], message }, ...deliverParticipants({ session: nextSession })],
    closing: [guest.id]
  };
};

/**
 * Lets the host end the session for everyone: each participant reads « Cette session est
 * terminée » and their connection closes; the session keeps only why it closed.
 */
const endSession = ({ session, seat, now }: CommandParams<undefined>): Outcome => {
  if (!seat.isHost) {
    return unchanged(session);
  }

  const to = getConnectedIds({ session });

  return {
    session: { status: 'closed', reason: 'ended', hostName: seat.name, closedAt: now },
    deliveries: [{ to, message: { type: 'closed', reason: 'ended', hostName: seat.name } }],
    closing: to
  };
};

/**
 * Lets a guest leave on purpose: their seat is free at once and the others see it. The host has no
 * other way out than ending the session: their connection closes and their seat waits for them.
 */
const leaveSession = ({ session, seat }: CommandParams<undefined>): Outcome => {
  if (seat.isHost) {
    return { session, deliveries: [], closing: [seat.id] };
  }

  const nextSession = { ...session, seats: session.seats.filter(other => other !== seat) };

  return {
    session: nextSession,
    deliveries: deliverParticipants({ session: nextSession }),
    closing: [seat.id]
  };
};

/**
 * Gives a participant a new first name, such as the host who changes it in Inviter, and tells
 * everyone; the same name changes nothing.
 */
const renameSeat = ({ session, seat, value: name }: CommandParams<string>): Outcome => {
  if (name === seat.name) {
    return unchanged(session);
  }

  const nextSession = {
    ...session,
    seats: session.seats.map(other => (other === seat ? { ...other, name } : other))
  };

  return {
    session: nextSession,
    deliveries: deliverParticipants({ session: nextSession }),
    closing: []
  };
};

/**
 * Applies a command of a participant to a running session (decision 0016): a key, which only the
 * host and the guests who may calculate press; a cursor, relayed to the others; a new first name;
 * and the commands of the host, the role of the guests, a removal and the end, which the session
 * ignores from a guest. A command from a participant who has no seat changes nothing.
 *
 * @returns The session after the command, and what it sends.
 */
export const applyCommand = ({
  session,
  participantId,
  command,
  now
}: ApplyCommandParams): Outcome => {
  const seat = findSeat({ session, participantId });

  if (!seat) {
    return unchanged(session);
  }

  switch (command.type) {
    case 'key':
      return pressKey({ session, seat, value: command.key, now });
    case 'cursor':
      return moveCursor({ session, seat, value: command.position, now });
    case 'guestRole':
      return chooseGuestRole({ session, seat, value: command.role, now });
    case 'remove':
      return removeGuest({ session, seat, value: command.participantId, now });
    case 'end':
      return endSession({ session, seat, value: undefined, now });
    case 'leave':
      return leaveSession({ session, seat, value: undefined, now });
    case 'rename':
      return renameSeat({ session, seat, value: command.name, now });
  }
};
