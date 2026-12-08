import reducer, {
  closeSettingsPanel,
  openSettingsPanel,
  selectOpenSettingsSection
} from './settingsSlice';
import type { SettingsSection } from './types';

/** Runs actions through the reducer from its initial state. */
const reduce = (...actions: ReturnType<typeof openSettingsPanel | typeof closeSettingsPanel>[]) =>
  actions.reduce(reducer, reducer(undefined, { type: '' }));

describe('settingsSlice', () => {
  it('starts with the panel closed', () => {
    expect(reduce()).toEqual({ openSection: null });
  });

  it.each(['effects', 'shortcuts'] as const)('opens the panel on %j', section => {
    expect(reduce(openSettingsPanel(section))).toEqual({ openSection: section });
  });

  it('moves an open panel to the part asked for', () => {
    expect(reduce(openSettingsPanel('effects'), openSettingsPanel('shortcuts'))).toEqual({
      openSection: 'shortcuts'
    });
  });

  it('gives back the same state when the panel opens on the part it shows', () => {
    const state = reduce(openSettingsPanel('effects'));

    expect(reducer(state, openSettingsPanel('effects'))).toBe(state);
  });

  it('closes the panel, even a closed one', () => {
    expect(reduce(openSettingsPanel('shortcuts'), closeSettingsPanel())).toEqual({
      openSection: null
    });
    expect(reduce(closeSettingsPanel())).toEqual({ openSection: null });
  });

  it.each(['', 'sound', 'Effects', null, undefined, 1, {}])(
    'ignores the unknown part %j',
    section => {
      const state = reduce(
        openSettingsPanel('effects'),
        openSettingsPanel(section as unknown as SettingsSection)
      );

      expect(state).toEqual({ openSection: 'effects' });
    }
  );

  it('selects the part that shows', () => {
    expect(selectOpenSettingsSection({ settings: { openSection: 'shortcuts' } })).toBe('shortcuts');
    expect(selectOpenSettingsSection({ settings: { openSection: null } })).toBeNull();
  });
});
