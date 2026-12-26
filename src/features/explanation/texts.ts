import type { TextsByLanguage } from '../language/language';

/** Texts of the button that opens the explanation. */
export interface ExplanationButtonTexts {
  /** Text of the button at rest, while the screen shows `0`: the rule of the calculator. */
  rest: string;
  /** Start of the text of the button after a surprising `=`, which shows on every screen. */
  resultStart: string;
  /** Middle of that text, which a low phone in portrait leaves out for want of room. */
  resultDetail: string;
  /** End of that text. */
  resultEnd: string;
}

/** Texts of the button, « Calcul de gauche à droite » then « Pourquoi ce résultat ? ». */
export const EXPLANATION_BUTTON_TEXTS: TextsByLanguage<ExplanationButtonTexts> = Object.freeze({
  fr: {
    rest: 'Calcul de gauche à droite',
    resultStart: 'Pourquoi',
    resultDetail: ' ce résultat',
    resultEnd: '\u00A0?'
  },
  en: {
    rest: 'Calculates left to right',
    resultStart: 'Why',
    resultDetail: ' this result',
    resultEnd: '?'
  }
});
