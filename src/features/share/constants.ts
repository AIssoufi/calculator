/**
 * Names of the parameters of a shared link, as the `Share` mockup writes it,
 * `/?c=1250x12%25&n=TVA+facture+Dupont`: the calculation, then its note. The main script reads
 * them to know whether to load the card of a shared calculation, so this file holds nothing else;
 * the constants of the share code sit next to it, in `utils/constants.ts`.
 */
export const LINK_PARAMS = Object.freeze({
  calculation: 'c',
  note: 'n'
});
