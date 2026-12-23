import type { GuestRole } from '../../types';

/** Title of the dialog (Invite mockup). */
export const INVITE_TITLE = 'Calculer à plusieurs';

/** Name of the button that closes the dialog. */
export const CLOSE_LABEL = 'Fermer';

/** Outline of the icon « x » of « Fermer ». */
export const CLOSE_ICON_PATH = 'M18 6 6 18M6 6l12 12';

/** What the link does, as the host reads it (Invite mockup). */
export const HOST_DESCRIPTION =
  'Toute personne qui a ce lien rejoint votre calculatrice. Elle voit votre curseur et vos calculs, vous voyez les siens.';

/** Small print under the buttons, as the host reads it (Invite mockup). */
export const HOST_FOOTNOTE =
  "Le lien cesse de fonctionner dès que vous terminez la session. Personne n'a besoin de compte pour rejoindre.";

/** Label of the field of the first name of the host (M11). */
export const NAME_LABEL = 'Votre prénom, vu par les invités';

/** Hidden label of the field of the link. */
export const LINK_LABEL = "Lien d'invitation";

/** Button that copies the link, and its toast (design system README, « Lien copié »). */
export const COPY_LINK = { label: 'Copier le lien', toast: 'Lien copié' } as const;

/** Button that opens the share menu of the system with the link, shown only where it exists. */
export const SHARE_LINK_LABEL = "Envoyer l'invitation…";

/** Toast of a share menu of the system that fails (design system README). */
export const SHARE_FAILED_TOAST = 'Partage impossible';

/** Title that the share menu of the system gives the link. */
export const SHARE_TITLE = 'Calculer à plusieurs';

/** Name of the error of a share menu closed without sharing, which says nothing. */
export const SHARE_ABORT_ERROR = 'AbortError';

/** Label of the choice of the host for the guests (Invite mockup). */
export const GUEST_ROLE_LABEL = 'Les invités';

/** Name of the group of the two choices, for assistive technologies (Invite mockup). */
export const GUEST_ROLE_GROUP_LABEL = 'Droits des invités';

/** The two choices of the host, in the order of the mockup. */
export const GUEST_ROLE_CHOICES: readonly { role: GuestRole; label: string }[] = Object.freeze([
  { role: 'calculate', label: 'Peuvent calculer' },
  { role: 'watch', label: 'Peuvent regarder' }
]);

/** Identifier of the host in the list, while the session does not exist yet. */
export const DRAFT_HOST_ID = 'draft-host';

/** Question before the way to the demonstration, for a visitor alone (InviteDemo mockup of #414). */
export const DEMO_QUESTION = 'Personne à inviter pour l’instant ?';
