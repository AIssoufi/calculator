import type { CalculatorSliceState } from '../../calculator/calculatorSlice';
import { toRecordedCalculation } from '../../history/utils/parse';
import { GUEST_ROLES } from '../constants';
import { GUEST_COLORS, HOST_COLOR } from '../participantColors';
import { isKeyId, readCursorPosition } from '../protocol';
import type { Participant, ParticipantColor, ServerMessage, SessionClosedReason } from '../types';

/** A message read from JSON, whose fields are not checked yet. */
type UncheckedMessage = Record<string, unknown>;

/** Colors a participant may have: the host's, then the guests'. */
const PARTICIPANT_COLORS: readonly ParticipantColor[] = [HOST_COLOR, ...GUEST_COLORS];

/** Reasons for which a session closes a connection, which the page ErrorSession shows. */
const CLOSED_REASONS: readonly SessionClosedReason[] = [
  'unknown',
  'full',
  'ended',
  'inactive',
  'removed',
  'disconnected',
  'unavailable'
];

/** Tells whether a value is a plain object, as `JSON.parse` gives for `{…}`. */
const isUnchecked = (value: unknown): value is UncheckedMessage =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Tells whether a value is one of the given texts. */
const isOneOf = <T extends string>(values: readonly T[], value: unknown): value is T =>
  (values as readonly unknown[]).includes(value);

/** Tells whether a value is a participant as the session describes them. */
const isParticipant = (value: unknown): value is Participant => {
  if (!isUnchecked(value)) {
    return false;
  }

  const { id, name, color, isHost, isConnected } = value;
  const hasTexts = typeof id === 'string' && typeof name === 'string';
  const hasFlags = typeof isHost === 'boolean' && typeof isConnected === 'boolean';

  return hasTexts && hasFlags && isOneOf(PARTICIPANT_COLORS, color);
};

/** Tells whether a value is a list of participants. */
const isParticipantList = (value: unknown): value is Participant[] =>
  Array.isArray(value) && value.every(isParticipant);

/**
 * Tells whether a value has the shape of a state of the calculator: an engine, and an expression
 * with its terms, which the screen reads.
 */
const isCalculatorState = (value: unknown): value is CalculatorSliceState => {
  if (!isUnchecked(value)) {
    return false;
  }

  const { engine, expression } = value;

  return isUnchecked(engine) && isUnchecked(expression) && Array.isArray(expression.terms);
};

/** Tells whether a value is a time in milliseconds, a finite number. */
const isTime = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Reads the message of a session that closes the connection, with its optional fields. */
const readClosed = ({ reason, hostName, retryAt }: UncheckedMessage): ServerMessage | null => {
  if (!isOneOf(CLOSED_REASONS, reason)) {
    return null;
  }

  return {
    type: 'closed',
    reason,
    ...(typeof hostName === 'string' && hostName !== '' ? { hostName } : {}),
    ...(isTime(retryAt) ? { retryAt } : {})
  };
};

/** Reads the move of the pointer of another participant, a point of the calculator or `null`. */
const readPeerCursor = ({ participantId, position }: UncheckedMessage): ServerMessage | null => {
  const cursorPosition = readCursorPosition(position);
  const isPeerCursor = typeof participantId === 'string' && cursorPosition !== undefined;

  return isPeerCursor ? { type: 'cursor', participantId, position: cursorPosition } : null;
};

/** Reads a message whose type is known, keeping only its own fields. */
const readMessage = (message: UncheckedMessage): ServerMessage | null => {
  const { participants, calculator, by, key, guestRole, you } = message;

  switch (message.type) {
    case 'preview':
      return isParticipantList(participants) ? { type: 'preview', participants } : null;
    case 'welcome': {
      const isWelcome =
        typeof you === 'string' &&
        isCalculatorState(calculator) &&
        isParticipantList(participants) &&
        isOneOf(GUEST_ROLES, guestRole);

      return isWelcome ? { type: 'welcome', you, calculator, participants, guestRole } : null;
    }
    case 'state': {
      const isState = isCalculatorState(calculator) && isKeyId(key) && typeof by === 'string';

      return isState ? { type: 'state', calculator, key, by } : null;
    }
    case 'result': {
      const calculation = toRecordedCalculation(message.calculation);
      const isResult = calculation !== null && typeof by === 'string';

      return isResult ? { type: 'result', calculation, by } : null;
    }
    case 'refused':
      return isKeyId(key) ? { type: 'refused', key } : null;
    case 'participants': {
      const isChange = isParticipantList(participants) && isOneOf(GUEST_ROLES, guestRole);

      return isChange ? { type: 'participants', participants, guestRole } : null;
    }
    case 'cursor':
      return readPeerCursor(message);
    case 'closed':
      return readClosed(message);
    default:
      return null;
  }
};

/**
 * Reads a message that a session sent to this browser, the cursors of the others included.
 *
 * @param data - The message as the WebSocket received it.
 * @returns The message, with only the fields of its type, or `null` for binary data, invalid
 * JSON, an unknown type, a field of the wrong type, or a message this page does not use yet.
 * @example
 * parseServerMessage('{"type":"refused","key":"digit-7"}'); // { type: 'refused', key: 'digit-7' }
 * parseServerMessage('{"type":"refused","key":"digit-12"}'); // null
 */
export const parseServerMessage = (data: unknown): ServerMessage | null => {
  if (typeof data !== 'string') {
    return null;
  }

  try {
    const message: unknown = JSON.parse(data);

    return isUnchecked(message) ? readMessage(message) : null;
  } catch {
    return null;
  }
};
