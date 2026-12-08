import type { UnknownAction } from '@reduxjs/toolkit';

import calculatorReducer, {
  pressAllClear,
  pressClearEntry,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign
} from '../../calculator/calculatorSlice';
import { OPERATORS } from '../../calculator/constants';
import { planComputedEffects, planEffects } from './planEffects';

/**
 * Presses keys from the initial state, and plans the effects of the last one with the states of
 * the engine before and after it.
 */
const planLastPress = (...actions: UnknownAction[]) => {
  const pressed = actions.slice(0, -1);
  const last = actions[actions.length - 1];
  const beforeState = pressed.reduce(calculatorReducer, calculatorReducer(undefined, { type: '' }));
  const afterState = calculatorReducer(beforeState, last);

  return planEffects({ action: last, before: beforeState.engine, after: afterState.engine });
};

/** Names the recipes of a plan, in order. */
const recipesOf = (...actions: UnknownAction[]) =>
  planLastPress(...actions)?.effects.map(({ recipe }) => recipe);

const ADD = pressOperator(OPERATORS.ADD);
const DIVIDE = pressOperator(OPERATORS.DIVIDE);

describe('planEffects', () => {
  it('starts from the key pressed', () => {
    expect(planLastPress(pressDigit('7'))?.keyId).toBe('digit-7');
    expect(planLastPress(pressAllClear())?.keyId).toBe('clear');
  });

  it.each([
    ['a digit', pressDigit('7'), 'cyan'],
    ['the comma', pressDecimalPoint(), 'cyan'],
    ['an operator', ADD, 'magenta'],
    ['equals', pressEquals(), 'amber'],
    ['the sign', pressToggleSign(), 'ink'],
    ['percent', pressPercent(), 'ink'],
    ['C', pressClearEntry(), 'ink'],
    ['AC', pressAllClear(), 'ink']
  ])('sends a wave in the color of the family of %s', (_, action, color) => {
    expect(planLastPress(action)?.effects[0]).toEqual({ recipe: 'wave', color });
  });

  describe('digits and the comma', () => {
    it('spray when the engine takes them', () => {
      expect(recipesOf(pressDigit('7'))).toEqual(['wave', 'spray']);
      expect(recipesOf(pressDecimalPoint())).toEqual(['wave', 'spray']);
    });

    it('only send their wave when the engine ignores them', () => {
      const tenDigits = Array.from({ length: 10 }, () => pressDigit('9'));

      expect(recipesOf(...tenDigits)).toEqual(['wave']);
      expect(recipesOf(pressDecimalPoint(), pressDecimalPoint())).toEqual(['wave']);
    });

    it('spray for a zero typed over a zero, as the mockup does', () => {
      expect(recipesOf(pressDigit('0'), pressDigit('0'))).toEqual(['wave', 'spray']);
    });
  });

  describe('operators', () => {
    it('throw a ring', () => {
      expect(recipesOf(pressDigit('2'), ADD)).toEqual(['wave', 'ring']);
      expect(recipesOf(ADD)).toEqual(['wave', 'ring']);
    });

    it('throw shards too when they cause an error', () => {
      expect(recipesOf(pressDigit('1'), DIVIDE, pressDigit('0'), ADD)).toEqual([
        'wave',
        'ring',
        'shards'
      ]);
    });

    it('only send their wave during an error', () => {
      expect(recipesOf(pressDigit('1'), DIVIDE, pressDigit('0'), pressEquals(), ADD)).toEqual([
        'wave'
      ]);
    });
  });

  describe('equals', () => {
    it('clears the line under the screen when it computes', () => {
      expect(recipesOf(pressDigit('1'), ADD, pressDigit('2'), pressEquals())).toEqual([
        'wave',
        'lineClear'
      ]);
    });

    it('clears the line again when it repeats the last operation', () => {
      expect(
        recipesOf(pressDigit('1'), ADD, pressDigit('2'), pressEquals(), pressEquals())
      ).toEqual(['wave', 'lineClear']);
    });

    it.each([
      ['without an operation', [pressEquals()]],
      ['after a lone number', [pressDigit('7'), pressEquals()]],
      ['after an operator without its operand', [pressDigit('5'), ADD, pressEquals()]],
      ['during an error', [pressDigit('1'), DIVIDE, pressDigit('0'), pressEquals(), pressEquals()]]
    ])('throws a small amber burst %s', (_, actions) => {
      expect(recipesOf(...actions)).toEqual(['wave', 'equalsBurst']);
    });

    it('throws shards when it causes an error', () => {
      expect(recipesOf(pressDigit('1'), DIVIDE, pressDigit('0'), pressEquals())).toEqual([
        'wave',
        'shards'
      ]);
    });
  });

  describe('functions', () => {
    it.each([
      ['the sign', pressToggleSign()],
      ['percent', pressPercent()]
    ])('spark when the engine takes %s', (_, action) => {
      expect(recipesOf(pressDigit('8'), action)).toEqual(['wave', 'spark']);
    });

    it('throw shards too when percent causes an error', () => {
      // `+ 999999999 %` takes a share of about 9.99999966e305, beyond the largest finite number.
      const nines = Array.from({ length: 9 }, () => pressDigit('9'));
      const hugeTotal = [...nines, pressOperator(OPERATORS.MULTIPLY), ...nines];
      const equals = Array.from({ length: 33 }, () => pressEquals());

      expect(recipesOf(...hugeTotal, ...equals, ADD, ...nines, pressPercent())).toEqual([
        'wave',
        'spark',
        'shards'
      ]);
    });

    it('only send their wave when the engine ignores them', () => {
      expect(recipesOf(pressPercent())).toEqual(['wave']);
      expect(
        recipesOf(pressDigit('1'), DIVIDE, pressDigit('0'), pressEquals(), pressToggleSign())
      ).toEqual(['wave']);
    });

    it('spark on C, always', () => {
      expect(recipesOf(pressDigit('4'), pressClearEntry())).toEqual(['wave', 'spark']);
      expect(recipesOf(pressClearEntry())).toEqual(['wave', 'spark']);
    });

    it('dissolve the number shown, in French, on AC', () => {
      const plan = planLastPress(
        pressDigit('1'),
        pressDigit('2'),
        pressDigit('5'),
        pressDigit('0'),
        ADD,
        pressAllClear()
      );

      expect(plan?.effects.slice(1)).toEqual([
        { recipe: 'spark' },
        { recipe: 'dissolve', text: '1\u202F250', color: 'ink' }
      ]);
    });

    it('dissolve the initial zero on AC too', () => {
      expect(planLastPress(pressAllClear())?.effects[2]).toEqual({
        recipe: 'dissolve',
        text: '0',
        color: 'ink'
      });
    });
  });

  it('plans nothing for an action that presses no key', () => {
    const state = calculatorReducer(undefined, { type: '' }).engine;

    expect(
      planEffects({ action: { type: 'effects/chooseEffectsSetting' }, before: state, after: state })
    ).toBeNull();
  });
});

describe('planComputedEffects', () => {
  it('plays the effects of a = that computes, from =: the amber wave and the line cleared', () => {
    expect(planComputedEffects()).toEqual({
      keyId: 'equals',
      effects: [{ recipe: 'wave', color: 'amber' }, { recipe: 'lineClear' }]
    });
  });

  it('plans what planEffects plans for a = that computes', () => {
    expect(planComputedEffects()).toEqual(
      planLastPress(pressDigit('7'), ADD, pressDigit('5'), pressEquals())
    );
  });
});
