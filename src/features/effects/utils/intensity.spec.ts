import { getSettingIntensity, isEffectsSetting } from './intensity';

describe('isEffectsSetting', () => {
  it.each(['full', 'soft', 'off'])('accepts %j', value => {
    expect(isEffectsSetting(value)).toBe(true);
  });

  it.each([null, undefined, '', 'Plein', 'FULL', 'toString', 1, {}])('refuses %j', value => {
    expect(isEffectsSetting(value)).toBe(false);
  });
});

describe('getSettingIntensity', () => {
  it.each([
    ['full', 1],
    ['soft', 0.4],
    ['off', 0]
  ] as const)('gives the intensity of %j as %d', (setting, intensity) => {
    expect(getSettingIntensity(setting)).toBe(intensity);
  });

  it('gives no intensity while the effects follow the system', () => {
    expect(getSettingIntensity(null)).toBeNull();
  });

  it('gives no intensity for an unknown setting', () => {
    expect(getSettingIntensity('loud' as never)).toBeNull();
  });
});
