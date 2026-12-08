import type { GuestRole } from '../../types';
import type { LiveConnection } from '../../client/types';

/** Name of the panel, its heading and its landmark (Collab mockup). */
export const SESSION_HISTORY_LABEL = 'Historique de la session';

/** A pill of the panel: its text and the class of its color. */
interface SyncPill {
  /** Text of the pill. */
  label: string;
  /** Class of its color, a state of `e-pill`. */
  className: string;
}

/**
 * Pill of the panel by state of the connection, in the texts and colors of the states of sync of
 * the history (design system README, « Comptes et synchronisation »): « Synchronisé » as the
 * Collab mockup shows it while the session is online.
 */
export const SYNC_PILLS: Readonly<Record<LiveConnection, SyncPill>> = Object.freeze({
  online: { label: 'Synchronisé', className: 'e-pill--live' },
  reconnecting: { label: 'Synchronisation…', className: 'e-pill--sync' },
  lost: { label: 'Hors ligne', className: 'e-pill--offline' }
});

/** First sentence of the reminder at the bottom of the panel (Collab mockup). */
export const INITIALS_NOTE = "Chaque calcul garde l'initiale de la personne qui a tapé =.";

/** Second sentence of the reminder for the host, by role of the guests: what Inviter changes. */
export const HOST_ROLE_NOTES: Readonly<Record<GuestRole, string>> = Object.freeze({
  calculate:
    'Les invités peuvent calculer ; vous pouvez les passer en lecture seule depuis Inviter.',
  watch: 'Les invités peuvent regarder ; vous pouvez les laisser calculer depuis Inviter.'
});

/** Second sentence of the reminder for a guest, by role of the guests, before who chose it. */
export const GUEST_ROLE_NOTES: Readonly<Record<GuestRole, string>> = Object.freeze({
  calculate: 'Les invités peuvent calculer, au choix',
  watch: 'Les invités peuvent regarder, au choix'
});

/** Who chose the role of the guests, for a guest who does not know the first name of the host. */
export const UNKNOWN_HOST_CHOICE = "de l'hôte";
