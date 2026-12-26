import type { TextsByLanguage } from '../language/language';
import { NO_BREAK_SPACE } from './constants';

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

/** Texts of the explanation of the order of the operations. */
export interface ExplanationTexts {
  /** Title of the explanation opened at rest. */
  restTitle: string;
  /** Gives the title of the explanation of a result, such as « Pourquoi 20 ? ». */
  formatTitle: (result: string) => string;
  /** The rule of the calculator. */
  rule: string;
  /** Gives the caption of the steps, when they are those of the visitor. */
  formatVisitorCaption: (calculation: string) => string;
  /** Gives the caption of the steps, when they are those of the example. */
  formatExampleCaption: (calculation: string) => string;
  /** What another calculator would answer, before its result. */
  scientific: string;
  /** Name of the button that closes the explanation. */
  close: string;
}

/** Texts of the explanation, « De gauche à droite » then « Pourquoi 20 ? ». */
export const EXPLANATION_TEXTS: TextsByLanguage<ExplanationTexts> = Object.freeze({
  fr: {
    restTitle: 'De gauche à droite',
    formatTitle: result => `Pourquoi ${result}${NO_BREAK_SPACE}?`,
    rule: 'Cette calculatrice calcule dans l’ordre où vous tapez, de gauche à droite, comme une calculatrice de poche.',
    formatVisitorCaption: calculation => `Votre calcul${NO_BREAK_SPACE}: ${calculation}`,
    formatExampleCaption: calculation => `Exemple${NO_BREAK_SPACE}: ${calculation}`,
    scientific: `Une calculatrice scientifique commence par les × et les ÷${NO_BREAK_SPACE}: elle afficherait`,
    close: 'Fermer'
  },
  en: {
    restTitle: 'Left to right',
    formatTitle: result => `Why ${result}?`,
    rule: 'This calculator works in the order you type, from left to right, like a pocket calculator.',
    formatVisitorCaption: calculation => `Your calculation: ${calculation}`,
    formatExampleCaption: calculation => `Example: ${calculation}`,
    scientific: 'A scientific calculator does × and ÷ first: it would show',
    close: 'Close'
  }
});
