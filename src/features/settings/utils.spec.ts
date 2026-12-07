import { isSettingsSection } from './utils';

describe('isSettingsSection', () => {
  it.each(['effects', 'shortcuts'])('accepts %j', value => {
    expect(isSettingsSection(value)).toBe(true);
  });

  it.each(['', 'raccourcis', 'EFFECTS', ' effects', 'toString', null, undefined, 0, ['effects']])(
    'refuses %j',
    value => {
      expect(isSettingsSection(value)).toBe(false);
    }
  );
});
