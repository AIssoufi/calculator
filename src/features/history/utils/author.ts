import { GUEST_COLORS, HOST_COLOR } from '../../session/participantColors';
import type { ParticipantColor } from '../../session/types';
import type { HistoryAuthor } from '../types';

/** The colors a participant of a session can have: the host's, then the guests'. */
const PARTICIPANT_COLORS: readonly ParticipantColor[] = [HOST_COLOR, ...GUEST_COLORS];

/** Tells whether a value is the color of a participant. */
const isParticipantColor = (value: unknown): value is ParticipantColor =>
  PARTICIPANT_COLORS.some(color => color === value);

/** Tells whether a value is an initial: one character, an emoji included, that is not a space. */
const isInitial = (value: unknown): value is string =>
  typeof value === 'string' && [...value].length === 1 && value.trim() !== '';

/**
 * Reads the author of a calculation from the storage, written by this app or altered by hand: an
 * initial, a color and the mark of the person of this browser, never a first name (écart #269).
 *
 * @param value - Any value, from the parsed JSON of the storage.
 * @returns The author, without the fields it does not know, or `null` when it is missing or a
 * field is invalid, so that the entry shows without an initial rather than not at all.
 * @example
 * toHistoryAuthor({ initial: 'S', color: 'peer-1', isSelf: false }); // the same author
 * toHistoryAuthor({ initial: 'S', color: 'red', isSelf: false }); // null
 */
export const toHistoryAuthor = (value: unknown): HistoryAuthor | null => {
  if (typeof value !== 'object' || value === null) {
    return null;
  }

  const { initial, color, isSelf } = value as Record<string, unknown>;
  const isValidAuthor =
    isInitial(initial) && isParticipantColor(color) && typeof isSelf === 'boolean';

  return isValidAuthor ? { initial, color, isSelf } : null;
};
