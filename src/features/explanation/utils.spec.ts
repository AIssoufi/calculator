import { ENGLISH_TRANSLATIONS } from '../../app/english';
import { EMPTY_EXPRESSION, KEY_IDS } from '../calculator/constants';
import { getDisplayValue } from '../calculator/engine';
import { explainOperationOrder } from '../calculator/operationOrder';
import { pressKeys } from '../calculator/testUtils';
import { setLanguage } from '../language/language';
import {
  EXAMPLE_ORDER,
  EXAMPLE_TERMS,
  EXPLANATION_BUTTON_CLASS,
  NO_BREAK_SPACE
} from './constants';
import { EXPLANATION_BUTTON_TEXTS } from './texts';
import { getExplanationMoment, getExplanationTexts, returnFocusToCalculator } from './utils';

/** Minus sign U+2212, as the screen writes it. */
const MINUS = '\u2212';

/** The texts of the example, whatever the title. */
const EXAMPLE_TEXTS = {
  steps: EXAMPLE_ORDER.steps,
  scientificResult: EXAMPLE_ORDER.scientificResult,
  caption: `Exemple${NO_BREAK_SPACE}: 2 + 3 × 4`
};

/** Gives what the button of the screen reads once the keys are pressed. */
const getScreen = (keys: string) => {
  const { engine, expression } = pressKeys(keys);

  return { displayValue: getDisplayValue(engine), expression };
};

/** Gives the texts of the explanation opened once the keys are pressed. */
const getTexts = (keys: string) => getExplanationTexts(pressKeys(keys).expression.terms);

describe('the texts of the explanation', () => {
  it('gives the example the steps that the calculator does', () => {
    expect(explainOperationOrder(EXAMPLE_TERMS)).toEqual(EXAMPLE_ORDER);
  });

  it('names the button after a result by its whole question, with a no-break space', () => {
    const { resultStart, resultDetail, resultEnd } = EXPLANATION_BUTTON_TEXTS.fr;

    expect(resultStart + resultDetail + resultEnd).toBe(`Pourquoi ce résultat${NO_BREAK_SPACE}?`);
  });
});

describe('getExplanationMoment', () => {
  it('tells the rule at rest', () => {
    expect(getExplanationMoment(getScreen(''))).toBe('rest');
    expect(getExplanationMoment({ displayValue: '0', expression: EMPTY_EXPRESSION })).toBe('rest');
  });

  it('tells why after a result that the priority of the operations would change', () => {
    expect(getExplanationMoment(getScreen('2+3*4='))).toBe('result');
  });

  it.each(['2', '2+', '2+3', '2+3*', '2+3*4', '0+', '2+3*4=5', '2+3*4=+'])(
    'hides while %s is typed',
    keys => {
      expect(getExplanationMoment(getScreen(keys))).toBeNull();
    }
  );

  it.each(['2+3=', '2*3+4=', '2+3*4==', '1/0=', '2+3/0='])('hides after %s', keys => {
    expect(getExplanationMoment(getScreen(keys))).toBeNull();
  });

  it('hides without a screen to read', () => {
    expect(getExplanationMoment()).toBeNull();
    expect(getExplanationMoment({})).toBeNull();
    expect(getExplanationMoment({ displayValue: 'Erreur' })).toBeNull();
  });
});

describe('getExplanationTexts', () => {
  it('shows the steps of the visitor', () => {
    expect(getTexts('2+3*4=')).toEqual({
      title: `Pourquoi 20${NO_BREAK_SPACE}?`,
      caption: `Votre calcul${NO_BREAK_SPACE}: 2 + 3 × 4`,
      steps: [
        { operation: '2 + 3', result: '5' },
        { operation: '5 × 4', result: '20' }
      ],
      scientificResult: '14'
    });
  });

  it('writes a negative result with the minus sign of the screen', () => {
    expect(getTexts('2+3*4-90=')).toMatchObject({
      title: `Pourquoi ${MINUS}70${NO_BREAK_SPACE}?`,
      scientificResult: `${MINUS}76`
    });
  });

  it('shows up to four operations of the visitor, and the example from five', () => {
    const four = getTexts('1+2*3+4*5=');
    const five = getTexts('1+2*3+4*5+6=');

    expect(four.caption).toBe(`Votre calcul${NO_BREAK_SPACE}: 1 + 2 × 3 + 4 × 5`);
    expect(four.steps).toHaveLength(4);
    expect(five).toEqual({
      ...EXAMPLE_TEXTS,
      title: `Pourquoi 71${NO_BREAK_SPACE}?`
    });
  });

  it('shows the example under the result of a calculation with a %', () => {
    expect(getTexts('50+10%*2=')).toEqual({
      ...EXAMPLE_TEXTS,
      title: `Pourquoi 110${NO_BREAK_SPACE}?`
    });
  });

  it.each(['', '2+3', '2*3+4='])('shows the rule and its example for « %s »', keys => {
    expect(getTexts(keys)).toEqual({ ...EXAMPLE_TEXTS, title: 'De gauche à droite' });
  });

  it('shows the rule and its example without terms', () => {
    expect(getExplanationTexts()).toEqual({ ...EXAMPLE_TEXTS, title: 'De gauche à droite' });
  });

  describe('in English', () => {
    beforeEach(() => {
      setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    });

    it('gives the title and the caption of the visitor', () => {
      expect(getTexts('2+3*4=')).toMatchObject({
        title: 'Why 20?',
        caption: 'Your calculation: 2 + 3 × 4'
      });
    });

    it('writes a comma in a result of 1250 or more', () => {
      expect(getTexts('2+250*5=')).toMatchObject({
        title: 'Why 1,260?',
        scientificResult: '1,252'
      });
    });

    it('gives the caption of the example from five operations', () => {
      expect(getTexts('1+2*3+4*5+6=').caption).toBe('Example: 2 + 3 × 4');
    });

    it('gives the title of the rule at rest', () => {
      expect(getTexts('').title).toBe('Left to right');
    });
  });
});

describe('returnFocusToCalculator', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('gives the focus to the button of the screen, or to = once it left', () => {
    document.body.innerHTML = `
      <button class="${EXPLANATION_BUTTON_CLASS}"></button>
      <button data-key-id="${KEY_IDS.equals}"></button>`;
    const [button, equals] = document.querySelectorAll('button');

    returnFocusToCalculator();
    expect(button).toHaveFocus();

    button.remove();
    returnFocusToCalculator();
    expect(equals).toHaveFocus();
  });

  it('leaves the focus where it is without a calculator', () => {
    expect(returnFocusToCalculator).not.toThrow();
    expect(document.body).toHaveFocus();
  });
});
