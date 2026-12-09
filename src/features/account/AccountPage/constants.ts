/** `arrow-left`: « Retour à la calculatrice » (Account mockup). */
export const BACK_ICON_PATH = 'M12 19 5 12l7-7M19 12H5';

/** `trash-2`: « Supprimer mon compte » (Account mockup). */
export const DELETE_ICON_PATH =
  'M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6';

/**
 * The most characters of a first name, as the Worker cuts it (worker/auth/constants.ts): as many
 * as a session accepts (`MAX_NAME_LENGTH` of the sessions), so that a first name chosen once works
 * everywhere (#310). Written here rather than imported, since the module of the sessions computes
 * lists at load that this page does not need; a test keeps both equal.
 */
export const DISPLAY_NAME_MAX_LENGTH = 30;

/** The word to type before deleting the account (Account mockup). */
export const DELETION_CONFIRMATION_WORD = 'SUPPRIMER';

/** The title of the tab on « Mon compte », in the form of the other pages of the site. */
export const ACCOUNT_PAGE_TITLE = 'Mon compte | Calculatrice';

/** The texts of « Mon compte » (Account mockup). */
export const ACCOUNT_PAGE_TEXTS = Object.freeze({
  back: 'Retour à la calculatrice',
  displayNameLabel: 'Prénom affiché dans les sessions',
  settingsSync: 'Synchroniser aussi les réglages',
  settingsSyncHint: 'Effets identiques sur tous vos appareils.',
  signOut: 'Se déconnecter',
  deletionTitle: 'Supprimer mon compte',
  deletionText:
    'Votre historique, vos notes et vos réglages sont effacés de nos serveurs sous 30 jours. ' +
    'Les calculs déjà sur vos appareils y restent.',
  deletionWarning: `Cette action est définitive. Tapez ${DELETION_CONFIRMATION_WORD} pour confirmer.`,
  confirmationLabel: 'Confirmation',
  deleteAccount: 'Supprimer mon compte',
  deleteForever: 'Supprimer définitivement'
});
