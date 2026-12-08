import type { GuestRole } from '../../../types';

/** Name of the participant of this browser in the list (Invite mockup). */
export const YOU_LABEL = 'Vous';

/** Role of the host in the list. */
export const HOST_ROLE_LABEL = 'Hôte';

/** Role of each guest in the list, as the host chose it (design system README, « Droits »). */
export const GUEST_ROLE_LABELS: Readonly<Record<GuestRole, string>> = Object.freeze({
  calculate: 'Peut calculer',
  watch: 'Peut regarder'
});

/** Button that removes a guest, which the host alone sees. */
export const REMOVE_LABEL = 'Retirer';

/** Selector of the « Retirer » buttons of the list, which take the focus after a removal. */
export const REMOVE_BUTTON_SELECTOR = '.participant-list__remove';
