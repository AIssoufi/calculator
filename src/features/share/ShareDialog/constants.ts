import { COPIED_TOAST } from '../../clipboard/constants';

/** Title of the Share dialog, which names it, as in the Share mockup. */
export const SHARE_DIALOG_TITLE = 'Partager ce calcul';

/** Name of the button that closes the dialog. */
export const CLOSE_LABEL = 'Fermer';

/** Label of the switch that puts the note in the link, the text and the image (`Switch`). */
export const INCLUDE_NOTE_LABEL = 'Inclure la note';

/** Name of the field that shows the link, hidden as in the Share mockup. */
export const LINK_FIELD_LABEL = 'Lien du calcul';

/**
 * Labels of the actions of the dialog, the toasts that confirm them (Share mockup, M6), and the
 * toast of a share menu of the system that fails (journal J111).
 */
export const SHARE_ACTIONS = Object.freeze({
  copyLink: { label: 'Copier le lien', toast: 'Lien copié' },
  copyText: { label: 'Copier en texte', toast: COPIED_TOAST },
  download: { label: 'Télécharger l’image', toast: 'Image enregistrée' },
  share: { label: 'Partager…', failedToast: 'Partage impossible' }
});

/** Line under the actions, as in the Share mockup, when the link carries a note. */
export const SHARE_PRIVACY_NOTE =
  'Le lien contient le calcul et la note, rien d’autre. Aucun compte n’est nécessaire pour l’ouvrir.';

/**
 * Line under the actions when the link carries no note: the calculation has none, or « Inclure la
 * note » leaves it out (recommendation of Q66, journal J121).
 */
export const SHARE_PRIVACY_NOTE_WITHOUT_NOTE =
  'Le lien contient le calcul, rien d’autre. Aucun compte n’est nécessaire pour l’ouvrir.';

/** Toast once the browser could not make the image (journal J111). */
export const DOWNLOAD_FAILED_TOAST = 'Image impossible à enregistrer';

/** Title of the content that « Partager… » hands to the share menu of the system. */
export const SYSTEM_SHARE_TITLE = 'Calcul partagé';

/** Name of the error of a share menu that the user closed, which says nothing went wrong. */
export const SHARE_ABORT_ERROR = 'AbortError';

/** `x`: closing the dialog, as in the Share mockup. */
export const CLOSE_ICON_PATH = 'M18 6 6 18M6 6l12 12';

/** `type`: copying the calculation as text. */
export const TEXT_ICON_PATH = 'M4 7V4h16v3M9 20h6M12 4v16';

/** `image`: downloading the image of the card. */
export const IMAGE_ICON_PATH =
  'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM21 15l-3.086-3.086a2 2 0 0 0-2.828 0L6 21';
