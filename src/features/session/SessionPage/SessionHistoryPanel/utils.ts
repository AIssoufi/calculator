import type { HistoryEntry } from '../../../history/types';
import type { GuestRole } from '../../types';
import { toOfName } from '../utils';
import { GUEST_ROLE_NOTES, HOST_ROLE_NOTES, INITIALS_NOTE, UNKNOWN_HOST_CHOICE } from './constants';

/** Parameters of {@link listSessionEntries}. */
interface ListSessionEntriesParams {
  /** Calculations of the history, newest first. @default [] */
  entries?: readonly HistoryEntry[];
  /** When this tab entered the session, in milliseconds since the epoch. */
  since: number;
}

/**
 * Picks the calculations of the session made since this tab entered it: those with the initial of
 * who pressed `=`, the results the session sent as those made here while the connection was lost,
 * from that time on. A calculation made alone keeps no author, and one of an earlier session is
 * older.
 *
 * @returns The calculations, in the order of the history, newest first.
 * @example
 * listSessionEntries({ entries, since: joinedAt });
 */
export const listSessionEntries = ({
  entries = [],
  since
}: ListSessionEntriesParams): HistoryEntry[] =>
  entries.filter(entry => {
    const isCalculationOfASession = entry.author !== undefined;
    const isMadeSinceArrival = entry.createdAt >= since;

    return isCalculationOfASession && isMadeSinceArrival;
  });

/** Parameters of {@link toSessionHistoryNote}. */
interface ToSessionHistoryNoteParams {
  /** Whether this browser hosts the session. @default false */
  isHost?: boolean;
  /** What the guests may do. @default 'calculate' */
  guestRole?: GuestRole;
  /** First name of the host, or `null` when unknown. @default null */
  hostName?: string | null;
}

/**
 * Writes the reminder at the bottom of « Historique de la session » (Collab mockup): that each
 * calculation keeps the initial of who pressed `=`, then what the guests may do, which the host
 * changes in Inviter and a guest learns who chose.
 *
 * @returns The two sentences.
 * @example
 * toSessionHistoryNote({ isHost: false, guestRole: 'watch', hostName: 'Adam' });
 * // "Chaque calcul garde l'initiale de la personne qui a tapé =. Les invités peuvent regarder,
 * // au choix d'Adam."
 */
export const toSessionHistoryNote = ({
  isHost = false,
  guestRole = 'calculate',
  hostName = null
}: ToSessionHistoryNoteParams = {}): string => {
  if (isHost) {
    return `${INITIALS_NOTE} ${HOST_ROLE_NOTES[guestRole]}`;
  }

  const chooser = hostName ? toOfName(hostName) : UNKNOWN_HOST_CHOICE;

  return `${INITIALS_NOTE} ${GUEST_ROLE_NOTES[guestRole]} ${chooser}.`;
};
