import type { HistoryEntry } from '../../../history/types';
import { DEFAULT_GUEST_ROLE, GUEST_ROLES } from '../../constants';
import type { GuestRole, Participant } from '../../types';
import {
  GUESTS_CHANGE_NOTE,
  GUESTS_ROLE_NOTES,
  HOST_CHOICE_NOTE,
  INITIALS_NOTE,
  ONE_GUEST_CHANGE_NOTE,
  ONE_GUEST_ROLE_NOTES,
  UNKNOWN_HOST_NAME
} from './constants';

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

/**
 * Tells whether a participant is a guest: anyone but the host.
 *
 * @param participant - A participant of the session.
 * @returns `true` for a guest.
 */
const isGuest = (participant: Participant): boolean => !participant.isHost;

/**
 * Lists the first names of the guests, the dropped seats included, as Inviter lists them.
 *
 * @param participants - Participants of the session, in order of arrival.
 * @returns The first names of the guests, in the same order.
 * @example
 * listGuestNames([adam, sarah]); // ['Sarah']
 */
export const listGuestNames = (participants: readonly Participant[] = []): string[] =>
  participants.filter(isGuest).map(({ name }) => name);

/** Parameters of {@link toSessionHistoryNote}. */
interface ToSessionHistoryNoteParams {
  /** Whether this browser hosts the session. @default false */
  isHost?: boolean;
  /** What the guests may do. @default 'calculate' */
  guestRole?: GuestRole;
  /** First names of the guests, the dropped seats included, as Inviter lists them. @default [] */
  guestNames?: readonly string[];
  /** First name of the host, or `null` when unknown. @default null */
  hostName?: string | null;
}

/** Parameters of {@link toHostRoleNote}. */
interface ToHostRoleNoteParams {
  /** What the guests may do. */
  guestRole: GuestRole;
  /** First names of the guests. */
  guestNames: readonly string[];
}

/**
 * Writes what the guests may do and where the host changes it (decision of #294): by the first
 * name of the only guest, otherwise as « Les invités », for several guests and before the first.
 *
 * @returns « Sarah peut calculer ; vous pouvez changer ses droits depuis Inviter. », or « Les
 * invités peuvent regarder ; vous pouvez changer leurs droits depuis Inviter. ».
 */
const toHostRoleNote = ({ guestRole, guestNames }: ToHostRoleNoteParams): string => {
  const [onlyGuestName = ''] = guestNames;
  const hasOneNamedGuest = guestNames.length === 1 && onlyGuestName !== '';
  const isKnownRole = GUEST_ROLES.includes(guestRole);
  const role = isKnownRole ? guestRole : DEFAULT_GUEST_ROLE;

  if (hasOneNamedGuest) {
    return `${onlyGuestName} ${ONE_GUEST_ROLE_NOTES[role]} ; ${ONE_GUEST_CHANGE_NOTE}`;
  }

  return `${GUESTS_ROLE_NOTES[role]} ; ${GUESTS_CHANGE_NOTE}`;
};

/**
 * Writes the reminder at the bottom of « Historique de la session » (Collab mockup, decision of
 * #294): that each calculation keeps the initial of who pressed `=`, then, for the host, what the
 * guests may do and where to change it, and, for a guest, who chooses.
 *
 * @returns The two sentences.
 * @example
 * toSessionHistoryNote({ isHost: true, guestRole: 'calculate', guestNames: ['Sarah'] });
 * // "Chaque calcul garde l'initiale de la personne qui a tapé =. Sarah peut calculer ; vous
 * // pouvez changer ses droits depuis Inviter."
 * toSessionHistoryNote({ isHost: false, hostName: 'Adam' });
 * // "Chaque calcul garde l'initiale de la personne qui a tapé =. Adam choisit qui peut calculer."
 */
export const toSessionHistoryNote = ({
  isHost = false,
  guestRole = DEFAULT_GUEST_ROLE,
  guestNames = [],
  hostName = null
}: ToSessionHistoryNoteParams = {}): string => {
  if (isHost) {
    return `${INITIALS_NOTE} ${toHostRoleNote({ guestRole, guestNames })}`;
  }

  return `${INITIALS_NOTE} ${hostName || UNKNOWN_HOST_NAME} ${HOST_CHOICE_NOTE}`;
};
