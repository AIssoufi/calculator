import type { GuestRole } from '../../types';

/** Name of the panel, its heading and its landmark (Collab mockup). */
export const SESSION_HISTORY_LABEL = 'Historique de la session';

/** First sentence of the reminder at the bottom of the panel (Collab mockup). */
export const INITIALS_NOTE = "Chaque calcul garde l'initiale de la personne qui a tapé =.";

/**
 * What the only guest may do, after their first name, in the reminder of the host (decision of
 * #294): « Sarah peut calculer ».
 */
export const ONE_GUEST_ROLE_NOTES: Readonly<Record<GuestRole, string>> = Object.freeze({
  calculate: 'peut calculer',
  watch: 'peut regarder'
});

/** Where the host changes the role of the only guest, after their role (decision of #294). */
export const ONE_GUEST_CHANGE_NOTE = 'vous pouvez changer ses droits depuis Inviter.';

/**
 * What the guests may do, in the reminder of the host of several guests or of none yet (decision
 * of #294).
 */
export const GUESTS_ROLE_NOTES: Readonly<Record<GuestRole, string>> = Object.freeze({
  calculate: 'Les invités peuvent calculer',
  watch: 'Les invités peuvent regarder'
});

/** Where the host changes the role of the guests, after their role (decision of #294). */
export const GUESTS_CHANGE_NOTE = 'vous pouvez changer leurs droits depuis Inviter.';

/** What the host chooses, after their first name, in the reminder of a guest (decision of #294). */
export const HOST_CHOICE_NOTE = 'choisit qui peut calculer.';

/** Who chooses, for a guest who does not know the first name of the host. */
export const UNKNOWN_HOST_NAME = "L'hôte";
