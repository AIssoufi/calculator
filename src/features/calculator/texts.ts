/** How a language writes the numbers of the calculator. */
export interface NumberFormat {
  /** Separator of the thousands on screen; a copied number has none. */
  thousandsSeparator: string;
  /** Mark that starts the decimals, on the screen, on its key and in a copied number. */
  decimalMark: string;
  /** Text after a number that the `%` key was applied to, in the expression. */
  percentSuffix: string;
  /** What the screen shows when an operation gives no finite result, as a division by zero does. */
  error: string;
}

/** Names of the keys, read by screen readers, for those whose label is a symbol. */
export interface KeyNames {
  /** The key `±`. */
  toggleSign: string;
  /** The key `%`. */
  percent: string;
  /** The key `÷`. */
  divide: string;
  /** The key `×`. */
  multiply: string;
  /** The key `−`. */
  subtract: string;
  /** The key `+`. */
  add: string;
  /** The key of the decimal mark. */
  decimalMark: string;
  /** The key `=`. */
  equals: string;
  /** The key `AC`: its name starts with its label, so that a voice command can say it. */
  allClear: string;
  /** The key `C`, for the same reason. */
  clearEntry: string;
}

/** Texts of the calculator itself. */
export interface CalculatorTexts {
  /** Name of the region of the calculator, its body, read by screen readers. */
  label: string;
  /** Name of the button over the result, which copies it (`Display` guideline). */
  copyResult: string;
  /** Names of the keys. */
  keyNames: Readonly<KeyNames>;
}

/**
 * How French writes numbers, as in `1 250,75`: the narrow no-break space U+202F between the
 * thousands, a comma before the decimals, and `12 %`.
 */
export const NUMBER_FORMAT: Readonly<NumberFormat> = Object.freeze({
  thousandsSeparator: '\u202F',
  decimalMark: ',',
  percentSuffix: ' %',
  error: 'Erreur'
});

/** Texts of the calculator in French. */
export const CALCULATOR_TEXTS: Readonly<CalculatorTexts> = Object.freeze({
  label: 'Calculatrice',
  copyResult: 'Copier le résultat',
  keyNames: {
    toggleSign: 'Changer de signe',
    percent: 'Pourcentage',
    divide: 'Diviser',
    multiply: 'Multiplier',
    subtract: 'Moins',
    add: 'Plus',
    decimalMark: 'Virgule',
    equals: 'Égal',
    allClear: 'AC, tout effacer',
    clearEntry: 'C, effacer la saisie'
  }
});
