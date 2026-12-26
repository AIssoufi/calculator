/** Texts of the sharing that the page shows before the Share dialog loads. */
export interface ShareTexts {
  /** Toast once the Share dialog fails to load, offline or after a deploy. */
  unavailableToast: string;
}

/** Texts of the sharing in French. */
export const SHARE_TEXTS: Readonly<ShareTexts> = Object.freeze({
  unavailableToast: 'Partage indisponible'
});
