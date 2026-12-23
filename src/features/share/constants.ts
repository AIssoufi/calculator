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

/**
 * `share-2`: « Partager le calcul » of a row of the history, and « Partager… » of the dialog. The
 * symbol of `index.html` that draws it, since the first page shows it (deviation #383).
 */
export const SHARE_ICON_SYMBOL = '#share-icon';

/**
 * Class of « Partager le calcul » of a row of the history: the Share dialog gives it the focus
 * back when the browser did not focus it on its click, as Safari does not.
 */
export const SHARE_OPENER_CLASS = 'share-opener';
