import { act, screen } from '@testing-library/react';

import { renderWithStore } from '../../../../app/testUtils';
import { chooseEffectsSetting } from '../../../effects/effectsSlice';
import { stubMatchMedia } from '../../../effects/testUtils';
import { setLanguage } from '../../../language/language';
import { EffectsControl } from './EffectsControl';

/** Box of the segment Doux in the tests, which jsdom does not lay out. */
const SOFT_BOX = { x: 126, y: 178, width: 54, height: 44 };

/** Gives the segments, in their order, and the names of the pressed ones. */
const readSegments = () => {
  const segments = screen.getAllByRole('button');
  const pressed = segments
    .filter(segment => segment.getAttribute('aria-pressed') === 'true')
    .map(segment => segment.textContent);

  return { segments, pressed };
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('EffectsControl', () => {
  it('shows the title, the description and the three segments of the Settings mockup', () => {
    renderWithStore({ ui: <EffectsControl /> });
    const group = screen.getByRole('group', { name: 'Effets' });

    expect(group).toHaveAccessibleDescription(
      'Particules et ondes à chaque touche. Désactivés par défaut si votre système réduit les animations.'
    );
    expect(group).toHaveClass('e-seg');
    expect(readSegments().segments.map(segment => segment.textContent)).toEqual([
      'Plein',
      'Doux',
      'Désactivés'
    ]);
  });

  it('shows its title, its description and its segments in English', () => {
    setLanguage({ language: 'en' });
    renderWithStore({ ui: <EffectsControl /> });

    expect(screen.getByRole('group', { name: 'Effects' })).toHaveAccessibleDescription(
      'Particles and ripples on every key. Off by default if your system reduces motion.'
    );
    expect(readSegments().segments.map(segment => segment.textContent)).toEqual([
      'Full',
      'Soft',
      'Off'
    ]);
  });

  it('presses Plein before any choice', () => {
    renderWithStore({ ui: <EffectsControl /> });

    expect(readSegments().pressed).toEqual(['Plein']);
  });

  it('presses Désactivés before any choice when the system asks for less motion, live', () => {
    const query = stubMatchMedia(true);

    renderWithStore({ ui: <EffectsControl /> });

    expect(readSegments().pressed).toEqual(['Désactivés']);

    act(() => {
      query.change(false);
    });

    expect(readSegments().pressed).toEqual(['Plein']);
  });

  it('chooses a setting, presses its segment alone, and keeps it for the next visit', async () => {
    const { store, storage, user } = renderWithStore({ ui: <EffectsControl /> });

    await user.click(screen.getByRole('button', { name: 'Doux' }));

    expect(store.getState().effects.setting).toBe('soft');
    expect(storage.items.get('calculator.effects')).toBe('soft');
    expect(readSegments().pressed).toEqual(['Doux']);
  });

  it('keeps the setting chosen when the system asks for less motion', () => {
    stubMatchMedia(true);
    const { store } = renderWithStore({ ui: <EffectsControl /> });

    act(() => {
      store.dispatch(chooseEffectsSetting('full'));
    });

    expect(readSegments().pressed).toEqual(['Plein']);
  });

  it('tells each choice with the center of its segment, the pressed one included', async () => {
    const onChoose = vi.fn();
    const { user } = renderWithStore({ ui: <EffectsControl onChoose={onChoose} /> });
    const soft = screen.getByRole('button', { name: 'Doux' });

    vi.spyOn(soft, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect(SOFT_BOX));
    await user.click(soft);
    await user.click(soft);

    expect(onChoose).toHaveBeenCalledTimes(2);
    expect(onChoose).toHaveBeenLastCalledWith({ setting: 'soft', origin: { x: 153, y: 200 } });
  });

  it('chooses from the keyboard too', async () => {
    const onChoose = vi.fn();
    const { store, user } = renderWithStore({ ui: <EffectsControl onChoose={onChoose} /> });

    screen.getByRole('button', { name: 'Désactivés' }).focus();
    await user.keyboard('{Enter}');

    expect(store.getState().effects.setting).toBe('off');
    expect(onChoose).toHaveBeenCalledWith({ setting: 'off', origin: { x: 0, y: 0 } });
  });

  it('chooses without anyone to tell', async () => {
    const { store, user } = renderWithStore({ ui: <EffectsControl /> });

    await user.click(screen.getByRole('button', { name: 'Désactivés' }));

    expect(store.getState().effects.setting).toBe('off');
  });
});
