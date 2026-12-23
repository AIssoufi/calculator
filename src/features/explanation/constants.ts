import { OPERATORS } from '../calculator/constants';
import type { OperationOrder } from '../calculator/operationOrder';
import type { ExpressionTerm } from '../calculator/types';

/** The no-break space U+00A0, before the double punctuation of French and around an `=`. */
export const NO_BREAK_SPACE = '\u00A0';

/** Text of the button at rest, while the screen shows `0`: the rule of the calculator. */
export const REST_BUTTON_TEXT = 'Calcul de gauche à droite';

/** Start of the text of the button after a surprising `=`, which shows on every screen. */
export const RESULT_BUTTON_START = 'Pourquoi';

/** Middle of that text, which a low phone in portrait leaves out for want of room. */
export const RESULT_BUTTON_DETAIL = ' ce résultat';

/** End of that text. */
export const RESULT_BUTTON_END = `${NO_BREAK_SPACE}?`;

/** Name of the button after a surprising `=`, whatever it shows: « Pourquoi ce résultat ? ». */
export const RESULT_BUTTON_LABEL = RESULT_BUTTON_START + RESULT_BUTTON_DETAIL + RESULT_BUTTON_END;

/** `info`: the icon of the button at rest. */
export const INFO_ICON_PATH = 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 16v-4M12 8h.01';

/** Class of the button, which takes the focus back once the explanation closes. */
export const EXPLANATION_BUTTON_CLASS = 'explanation-button';

/** Identifier of the title, which names the panel and the sheet. */
export const EXPLANATION_TITLE_ID = 'explanation-title';

/** Class of the part of the explanation that a drag scrolls rather than closing the sheet. */
export const EXPLANATION_BODY_CLASS = 'explanation__body';

/** Title of the explanation opened at rest. */
export const REST_TITLE = 'De gauche à droite';

/** The rule of the calculator. */
export const RULE_TEXT =
  'Cette calculatrice calcule dans l’ordre où vous tapez, de gauche à droite, comme une calculatrice de poche.';

/** Start of the caption of the steps, when they are those of the visitor. */
export const VISITOR_CAPTION = 'Votre calcul';

/** Start of the caption of the steps, when they are those of the example. */
export const EXAMPLE_CAPTION = 'Exemple';

/** What another calculator would answer, before its result. */
export const SCIENTIFIC_TEXT = `Une calculatrice scientifique commence par les × et les ÷${NO_BREAK_SPACE}: elle afficherait`;

/** Name of the button that closes the explanation. */
export const CLOSE_LABEL = 'Fermer';

/** `x`: the button that closes the explanation. */
export const CLOSE_ICON_PATH = 'M18 6 6 18M6 6l12 12';

/** Most steps the explanation shows of a calculation: a longer one gives way to the example. */
export const MAX_VISITOR_STEPS = 4;

/** The example, `2 + 3 × 4`. */
export const EXAMPLE_TERMS: readonly ExpressionTerm[] = Object.freeze<ExpressionTerm[]>([
  { type: 'number', value: '2' },
  { type: 'operator', operator: OPERATORS.ADD },
  { type: 'number', value: '3' },
  { type: 'operator', operator: OPERATORS.MULTIPLY },
  { type: 'number', value: '4' }
]);

/** The order of the operations of {@link EXAMPLE_TERMS}, as `explainOperationOrder` gives it. */
export const EXAMPLE_ORDER: Readonly<OperationOrder> = Object.freeze({
  result: '20',
  scientificResult: '14',
  steps: [
    { operation: '2 + 3', result: '5' },
    { operation: '5 × 4', result: '20' }
  ]
});
