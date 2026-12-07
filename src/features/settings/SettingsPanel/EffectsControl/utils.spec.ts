import type { EffectsSetting } from '../../../effects/types';
import { getShownEffectsSetting } from './utils';

describe('getShownEffectsSetting', () => {
  it.each(['full', 'soft', 'off'] as const)(
    'shows the setting chosen, %j, whatever the system',
    setting => {
      expect(getShownEffectsSetting({ setting, isReducedMotion: false })).toBe(setting);
      expect(getShownEffectsSetting({ setting, isReducedMotion: true })).toBe(setting);
    }
  );

  it('shows Plein before any choice', () => {
    expect(getShownEffectsSetting({ setting: null, isReducedMotion: false })).toBe('full');
  });

  it('shows Désactivés before any choice when the system asks for less motion', () => {
    expect(getShownEffectsSetting({ setting: null, isReducedMotion: true })).toBe('off');
  });

  it.each(['loud', '', undefined, 'toString', 1])(
    'counts the unknown setting %j as no choice',
    setting => {
      const unknown = setting as unknown as EffectsSetting;

      expect(getShownEffectsSetting({ setting: unknown, isReducedMotion: false })).toBe('full');
      expect(getShownEffectsSetting({ setting: unknown, isReducedMotion: true })).toBe('off');
    }
  );
});
