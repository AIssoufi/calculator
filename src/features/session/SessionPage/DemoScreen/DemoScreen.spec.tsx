import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderWithStore } from '../../../../app/testUtils';
import { chooseEffectsSetting } from '../../../effects/effectsSlice';
import { START_DELAY_MS, TRAVEL_DELAY_MS } from './constants';
import { DemoScreen } from './DemoScreen';

/** Renders the demonstration, with the effects off unless told otherwise. */
const renderDemo = ({ isCalm = true } = {}) => {
  const onLeave = vi.fn();
  const rendered = renderWithStore({ ui: <DemoScreen onLeave={onLeave} /> });

  if (isCalm) {
    act(() => {
      rendered.store.dispatch(chooseEffectsSetting('off'));
    });
  }

  return {
    ...rendered,
    onLeave,
    getResult: () => rendered.container.querySelector('.e-screen__result')
  };
};

describe('DemoScreen', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('says that its people are not real, in the title, which has the focus', () => {
    renderDemo();

    const title = screen.getByRole('heading', { level: 1 });

    expect(title).toHaveTextContent('Démonstration · participants fictifs');
    expect(title).toHaveFocus();
    expect(title).toHaveAccessibleDescription(/Pythagore et Hypatie, chacun sur son écran/);
  });

  it('goes through the four moments and back, each at its end at once when nothing moves', async () => {
    const { user, getResult } = renderDemo();
    const next = screen.getByRole('button', { name: 'Suivant' });

    expect(getResult()).toHaveTextContent('0');

    await user.click(next);
    expect(getResult()).toHaveTextContent('84');
    expect(screen.getByRole('status')).toHaveTextContent('Pythagore tape 48 + 36');

    await user.click(next);
    expect(getResult()).toHaveTextContent('21');

    await user.click(next);
    expect(screen.getByRole('status')).toHaveTextContent('Les deux calculs restent');
    expect(next).toHaveTextContent('Revoir');
    expect(next).toHaveFocus();

    await user.click(next);
    expect(getResult()).toHaveTextContent('0');
    expect(next).toHaveTextContent('Suivant');
  });

  it('types key by key when it may move', () => {
    vi.useFakeTimers();

    const { getResult } = renderDemo({ isCalm: false });

    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    expect(getResult()).toHaveTextContent('0');

    // The timer of a step starts once the previous step is on the page.
    act(() => vi.advanceTimersByTime(START_DELAY_MS));
    act(() => vi.advanceTimersByTime(TRAVEL_DELAY_MS));
    expect(getResult()).toHaveTextContent('4');
  });

  it('is left from the first of its two buttons, the keys of the picture being none', async () => {
    const { user, onLeave } = renderDemo();
    const [leave, next, ...others] = screen.getAllByRole('button');

    expect(leave).toHaveAccessibleName('Quitter la démonstration');
    expect(next).toHaveAccessibleName('Suivant');
    expect(others).toEqual([]);

    leave?.focus();
    await user.keyboard('{Enter}');

    expect(onLeave).toHaveBeenCalledOnce();
  });

  it('computes nothing from the keyboard, neither in it nor in the calculator of the visitor', async () => {
    const { user, store, getResult } = renderDemo();
    const before = store.getState().calculator;

    await user.keyboard('78+2=');

    expect(getResult()).toHaveTextContent('0');
    expect(store.getState().calculator).toBe(before);
  });

  it('explains itself at a press on the picture', () => {
    const { container } = renderDemo();

    fireEvent.click(container.querySelector('.demo-picture') as Element);

    expect(screen.getByText('Vous regardez une démonstration')).toBeInTheDocument();
  });

  it('draws the canvases of the effects only when it may move', () => {
    expect(renderDemo({ isCalm: false }).container.querySelector('canvas')).toBeInTheDocument();
    expect(renderDemo().container.querySelector('canvas')).toBeNull();
  });

  it('does nothing at « Quitter la démonstration » without a way out', async () => {
    const { user } = renderWithStore({ ui: <DemoScreen /> });

    await user.click(screen.getByRole('button', { name: 'Quitter la démonstration' }));

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
