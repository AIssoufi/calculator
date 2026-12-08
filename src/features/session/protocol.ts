import type { KeyId } from '../calculator/types';
import {
  GUEST_ROLES,
  JOIN_INTENTS,
  MAX_CLIENT_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  RANDOM_ID_PATTERN,
  SESSION_KEY_IDS
} from './constants';
import type { ClientMessage, CursorPosition, HelloMessage } from './types';

/** A message read from JSON, whose fields are not checked yet. */
type UncheckedMessage = Record<string, unknown>;

/** Spaces, tabs and line breaks, which a first name keeps as one space between its words. */
const WHITESPACE_PATTERN = /\s+/g;

/** Control characters, which no first name holds. */
const CONTROL_CHARACTER_PATTERN = /\p{Cc}/u;

/** Tells whether a value is a plain object, as `JSON.parse` gives for `{…}`. */
const isUncheckedMessage = (value: unknown): value is UncheckedMessage =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Tells whether a value is one of the given texts. */
const isOneOf = <T extends string>(values: readonly T[], value: unknown): value is T =>
  (values as readonly unknown[]).includes(value);

/** Tells whether a value is a fraction of the calculator, from 0 to 1. */
const isFraction = (value: unknown): value is number =>
  typeof value === 'number' && value >= 0 && value <= 1;

/**
 * Tells whether a value is the identifier of one of the 19 keys of the keypad, such as a key press
 * received from a participant of a shared session.
 *
 * @param value - Any value.
 * @returns `false` for anything else, such as `'digit-12'`, `'operator-x'` or `7`.
 */
export const isKeyId = (value: unknown): value is KeyId => isOneOf(SESSION_KEY_IDS, value);

/**
 * Tells whether a value is a random identifier of 128 bits in base64url, as a session and the
 * seat of a browser are named.
 *
 * @param value - Any value, such as the last part of `/session/<id>`.
 * @returns Whether it has the 22 characters of base64url of such an identifier.
 * @example
 * isRandomId('q7Hk2Lm9Xa4TbN8vRc3PwE'); // true
 * isRandomId('7f3a9c'); // false
 */
export const isRandomId = (value: unknown): value is string =>
  typeof value === 'string' && RANDOM_ID_PATTERN.test(value);

/**
 * Cleans a first name typed by a participant: each run of spaces, tabs or line breaks made one
 * space, then trimmed.
 *
 * @param value - Any value.
 * @returns The first name, or `null` for a value that is not a text, an empty name, a name longer
 * than {@link MAX_NAME_LENGTH} characters or one that holds another control character.
 * @example
 * normalizeName('  Sarah   Ben  '); // 'Sarah Ben'
 * normalizeName('   '); // null
 */
export const normalizeName = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }

  const name = value.replace(WHITESPACE_PATTERN, ' ').trim();
  const length = [...name].length;
  const hasValidLength = length > 0 && length <= MAX_NAME_LENGTH;
  const hasControlCharacter = CONTROL_CHARACTER_PATTERN.test(name);

  return hasValidLength && !hasControlCharacter ? name : null;
};

/**
 * Reads the position of a cursor message, as the session and the browser both receive it: two
 * fractions of the calculator, from 0 to 1.
 *
 * @param value - The field `position` of the message, not checked yet.
 * @returns A point of the calculator with only `x` and `y`, `null` for a cursor that left it, or
 * `undefined` for any other value, such as a fraction out of range, `NaN` or a missing field.
 * @example
 * readCursorPosition({ x: 0.25, y: 0.5, z: 3 }); // { x: 0.25, y: 0.5 }
 * readCursorPosition({ x: 1.5, y: 0 }); // undefined
 */
export const readCursorPosition = (value: unknown): CursorPosition | null | undefined => {
  if (value === null) {
    return null;
  }

  if (!isUncheckedMessage(value)) {
    return undefined;
  }

  const { x, y } = value;
  const isInsideCalculator = isFraction(x) && isFraction(y);

  return isInsideCalculator ? { x, y } : undefined;
};

/** Reads a hello, with its first name cleaned. */
const readHello = ({ intent, secret, name }: UncheckedMessage): HelloMessage | null => {
  const cleanName = normalizeName(name);
  const isValidHello = isOneOf(JOIN_INTENTS, intent) && isRandomId(secret) && cleanName !== null;

  return isValidHello ? { type: 'hello', intent, secret, name: cleanName } : null;
};

/** Reads a message whose type is known, keeping only its own fields. */
const readMessage = (message: UncheckedMessage): ClientMessage | null => {
  switch (message.type) {
    case 'hello':
      return readHello(message);
    case 'peek':
      return { type: 'peek' };
    case 'key':
      return isKeyId(message.key) ? { type: 'key', key: message.key } : null;
    case 'cursor': {
      const position = readCursorPosition(message.position);

      return position === undefined ? null : { type: 'cursor', position };
    }
    case 'guestRole':
      return isOneOf(GUEST_ROLES, message.role) ? { type: 'guestRole', role: message.role } : null;
    case 'remove':
      return typeof message.participantId === 'string'
        ? { type: 'remove', participantId: message.participantId }
        : null;
    case 'end':
      return { type: 'end' };
    case 'leave':
      return { type: 'leave' };
    case 'rename': {
      const name = normalizeName(message.name);

      return name === null ? null : { type: 'rename', name };
    }
    default:
      return null;
  }
};

/**
 * Reads a message that a browser sent to its session, against the message types that the browser
 * and the session share (decision 0016). The session closes the connection of a browser that
 * sends anything else.
 *
 * @param data - The message as the WebSocket received it: a text, or the bytes of a binary
 * message.
 * @returns The message, with only the fields of its type and a cleaned first name, or `null` for
 * binary data, a text longer than {@link MAX_CLIENT_MESSAGE_LENGTH}, invalid JSON, an unknown
 * type or a field of the wrong type or out of range.
 * @example
 * parseClientMessage('{"type":"key","key":"digit-7"}'); // { type: 'key', key: 'digit-7' }
 * parseClientMessage('{"type":"key","key":"digit-12"}'); // null
 */
export const parseClientMessage = (data: unknown): ClientMessage | null => {
  if (typeof data !== 'string' || data.length > MAX_CLIENT_MESSAGE_LENGTH) {
    return null;
  }

  try {
    const message: unknown = JSON.parse(data);

    return isUncheckedMessage(message) ? readMessage(message) : null;
  } catch {
    return null;
  }
};
