/** Texts of the account that the page shows before the code of the account loads. */
export interface AccountTexts {
  /** The label of the chip of the header, and of the link of the history (Main mockup). */
  signIn: string;
  /** The toast of a sign-out that the Worker refused or could not receive. */
  signOutFailedToast: string;
  /** The toast of a deletion of the account that failed the same way. */
  deletionFailedToast: string;
  /** The toast of a new first name that failed the same way. */
  displayNameFailedToast: string;
  /** The toast of a new first name that the Worker kept. */
  displayNameSavedToast: string;
  /** The toast of a part of the account that failed to load. */
  unavailableToast: string;
}

/** Texts of the account in French. */
export const ACCOUNT_TEXTS: Readonly<AccountTexts> = Object.freeze({
  signIn: 'Se connecter',
  signOutFailedToast: 'Déconnexion impossible',
  deletionFailedToast: 'Suppression impossible',
  displayNameFailedToast: 'Prénom non enregistré',
  displayNameSavedToast: 'Prénom enregistré',
  unavailableToast: 'Compte indisponible'
});
