// The constants that the main script needs: it carries this file whole, so the constants of the
// share code, which load on demand, sit apart, in `utils/constants.ts` and next to their
// components.

/**
 * Names of the parameters of a shared link, as the `Share` mockup writes it,
 * `/?c=1250x12%25&n=TVA+facture+Dupont`: the calculation, then its note. The main script reads
 * them to know whether to load the card of a shared calculation.
 */
export const LINK_PARAMS = Object.freeze({
  calculation: 'c',
  note: 'n'
});

/**
 * Toast once the Share dialog fails to load, offline or after a deploy, with « Recharger », as the
 * history says it (answer to Q48, journal J111).
 */
export const SHARE_UNAVAILABLE_TOAST = 'Partage indisponible';

/** `share-2`: « Partager le calcul » of a row of the history, and « Partager… » of the dialog. */
export const SHARE_ICON_PATH =
  'M21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98';

/**
 * Class of « Partager le calcul » of a row of the history: the Share dialog gives it the focus
 * back when the browser did not focus it on its click, as Safari does not.
 */
export const SHARE_OPENER_CLASS = 'share-opener';
