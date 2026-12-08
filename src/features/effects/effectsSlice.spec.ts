import reducer, { chooseEffectsSetting, selectEffectsSetting } from './effectsSlice';
import type { EffectsSetting } from './types';

/** Runs actions through the reducer from its initial state. */
const reduce = (...actions: ReturnType<typeof chooseEffectsSetting>[]) =>
  actions.reduce(reducer, reducer(undefined, { type: '' }));

describe('effectsSlice', () => {
  it('follows the system before any choice', () => {
    expect(reduce()).toEqual({ setting: null });
  });

  it.each(['full', 'soft', 'off'] as const)('chooses %j', setting => {
    expect(reduce(chooseEffectsSetting(setting))).toEqual({ setting });
  });

  it('gives back the same state when the setting chosen is chosen again', () => {
    const state = reduce(chooseEffectsSetting('soft'));

    expect(reducer(state, chooseEffectsSetting('soft'))).toBe(state);
  });

  it('follows the system again once the choice is reset', () => {
    expect(reduce(chooseEffectsSetting('off'), chooseEffectsSetting(null))).toEqual({
      setting: null
    });
  });

  it.each(['loud', '', undefined])('ignores the unknown setting %j', setting => {
    const state = reduce(
      chooseEffectsSetting('soft'),
      chooseEffectsSetting(setting as unknown as EffectsSetting)
    );

    expect(state).toEqual({ setting: 'soft' });
  });

  it('selects the setting', () => {
    expect(selectEffectsSetting({ effects: { setting: 'soft' } })).toBe('soft');
  });
});
